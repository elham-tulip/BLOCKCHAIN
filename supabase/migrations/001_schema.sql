-- ============================================================================
-- Give2Learn — Migration 001: Core Application Schema
-- Target: Supabase PostgreSQL
--
-- Notes:
-- - Ethereum Sepolia is the source of truth for financial transactions.
-- - PostgreSQL stores off-chain application data and idempotently indexed
--   on-chain events.
-- - Personal student data and private documents are NEVER stored on-chain.
-- - Campaign verification and fund withdrawal authorization are separate
--   controls enforced via dedicated boolean flags on profiles.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- Enums
-- ----------------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum ('student', 'donor', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.campaign_type as enum ('individual', 'university');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.campaign_category as enum (
    'education_materials',
    'food_necessities',
    'accommodation',
    'transportation',
    'emergency_assistance',
    'other'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.application_status as enum (
    'draft',
    'submitted',
    'under_review',
    'info_requested',
    'approved',
    'rejected'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.campaign_status as enum (
    'draft',
    'pending_review',
    'info_requested',
    'approved',
    'active',
    'completed',
    'rejected',
    'suspended'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.tx_status as enum ('pending', 'confirmed', 'failed');
exception when duplicate_object then null; end $$;

-- ----------------------------------------------------------------------------
-- Shared updated_at trigger helper
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1. profiles (linked 1:1 with auth.users)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  role public.user_role not null default 'student',
  university text,
  department text,
  student_year text,
  phone text,
  wallet_address text,
  -- Separation of controls for administrators only:
  can_verify_campaigns boolean not null default false,
  can_authorize_withdrawals boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_wallet_address_format check (
    wallet_address is null or wallet_address ~ '^0x[a-fA-F0-9]{40}$'
  ),
  constraint chk_admin_only_controls check (
    role = 'admin' or (can_verify_campaigns = false and can_authorize_withdrawals = false)
  )
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create index if not exists idx_profiles_role on public.profiles(role);

-- ----------------------------------------------------------------------------
-- 2. student_applications (private student assistance requests)
-- ----------------------------------------------------------------------------
create table if not exists public.student_applications (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) >= 5),
  category public.campaign_category not null,
  university text not null,
  department text,
  circumstances text not null check (char_length(trim(circumstances)) >= 20),
  target_etb numeric(14, 2) not null check (target_etb > 0),
  status public.application_status not null default 'draft',
  admin_feedback text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  submitted_at timestamptz,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_student_applications_updated_at on public.student_applications;
create trigger trg_student_applications_updated_at
  before update on public.student_applications
  for each row execute function public.set_updated_at();

create index if not exists idx_applications_student_id on public.student_applications(student_id);
create index if not exists idx_applications_status on public.student_applications(status);

-- ----------------------------------------------------------------------------
-- 3. campaigns (publicly readable only when approved/active/completed)
-- ----------------------------------------------------------------------------
create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  application_id uuid unique references public.student_applications(id) on delete set null,
  created_by uuid not null references public.profiles(id) on delete restrict,
  campaign_type public.campaign_type not null,
  category public.campaign_category not null,
  title text not null check (char_length(trim(title)) >= 5),
  summary text not null,
  story text not null,
  university text not null,
  department_or_scope text,
  -- ETB target for local planning only (no invented ETB->ETH conversion rate).
  target_etb numeric(14, 2) not null check (target_etb > 0),
  -- On-chain linking (populated once smart contract is deployed in Phase 6).
  onchain_campaign_id bigint unique,
  recipient_wallet text,
  recipient_governance_note text,
  -- Indexed testnet totals in Wei (exact integer math, no floating-point error).
  total_donated_wei numeric(78, 0) not null default 0 check (total_donated_wei >= 0),
  total_withdrawn_wei numeric(78, 0) not null default 0 check (total_withdrawn_wei >= 0),
  status public.campaign_status not null default 'draft',
  is_verified boolean not null default false,
  verified_at timestamptz,
  verified_by uuid references public.profiles(id) on delete set null,
  is_demo_data boolean not null default false,
  cover_image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_campaign_recipient_wallet check (
    recipient_wallet is null or recipient_wallet ~ '^0x[a-fA-F0-9]{40}$'
  ),
  constraint chk_university_governance_note check (
    campaign_type <> 'university'
    or status not in ('approved', 'active', 'completed')
    or (recipient_governance_note is not null and char_length(trim(recipient_governance_note)) >= 10)
  )
);

drop trigger if exists trg_campaigns_updated_at on public.campaigns;
create trigger trg_campaigns_updated_at
  before update on public.campaigns
  for each row execute function public.set_updated_at();

create index if not exists idx_campaigns_status on public.campaigns(status);
create index if not exists idx_campaigns_type on public.campaigns(campaign_type);
create index if not exists idx_campaigns_category on public.campaigns(category);
create index if not exists idx_campaigns_created_by on public.campaigns(created_by);

-- ----------------------------------------------------------------------------
-- 4. campaign_documents (metadata for private Supabase Storage objects ONLY)
-- ----------------------------------------------------------------------------
create table if not exists public.campaign_documents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  application_id uuid references public.student_applications(id) on delete cascade,
  campaign_id uuid references public.campaigns(id) on delete cascade,
  storage_bucket text not null default 'student-documents',
  storage_path text not null unique,
  original_filename text not null,
  mime_type text not null,
  file_size_bytes bigint not null check (file_size_bytes > 0 and file_size_bytes <= 10485760),
  document_type text not null default 'supporting_document',
  created_at timestamptz not null default now(),
  constraint chk_doc_linked_to_record check (
    application_id is not null or campaign_id is not null
  )
);

create index if not exists idx_documents_owner_id on public.campaign_documents(owner_id);
create index if not exists idx_documents_application_id on public.campaign_documents(application_id);
create index if not exists idx_documents_campaign_id on public.campaign_documents(campaign_id);

-- ----------------------------------------------------------------------------
-- 5. verifications (audit trail of admin review decisions)
-- ----------------------------------------------------------------------------
create table if not exists public.verifications (
  id uuid primary key default gen_random_uuid(),
  verifier_id uuid not null references public.profiles(id) on delete restrict,
  application_id uuid references public.student_applications(id) on delete cascade,
  campaign_id uuid references public.campaigns(id) on delete cascade,
  decision text not null check (
    decision in ('approved', 'rejected', 'info_requested', 'suspended', 'reinstated')
  ),
  notes text,
  onchain_tx_hash text,
  created_at timestamptz not null default now(),
  constraint chk_verification_target check (
    application_id is not null or campaign_id is not null
  )
);

create index if not exists idx_verifications_application_id on public.verifications(application_id);
create index if not exists idx_verifications_campaign_id on public.verifications(campaign_id);

-- ----------------------------------------------------------------------------
-- 6. donations (indexed Sepolia ETH donations — idempotent unique key)
-- ----------------------------------------------------------------------------
create table if not exists public.donations (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete restrict,
  donor_wallet text not null check (donor_wallet ~ '^0x[a-fA-F0-9]{40}$'),
  amount_wei numeric(78, 0) not null check (amount_wei > 0),
  chain_id integer not null default 11155111, -- Ethereum Sepolia
  tx_hash text not null check (tx_hash ~ '^0x[a-fA-F0-9]{64}$'),
  log_index integer not null check (log_index >= 0),
  block_number bigint not null check (block_number >= 0),
  block_timestamp timestamptz,
  status public.tx_status not null default 'confirmed',
  created_at timestamptz not null default now(),
  constraint uq_donations_chain_tx_log unique (chain_id, tx_hash, log_index)
);

create index if not exists idx_donations_campaign_id on public.donations(campaign_id);
create index if not exists idx_donations_donor_wallet on public.donations(donor_wallet);
create index if not exists idx_donations_block_number on public.donations(block_number desc);

-- ----------------------------------------------------------------------------
-- 7. withdrawals (indexed authorized Sepolia withdrawals — idempotent)
-- ----------------------------------------------------------------------------
create table if not exists public.withdrawals (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete restrict,
  authorized_by uuid references public.profiles(id) on delete set null,
  recipient_wallet text not null check (recipient_wallet ~ '^0x[a-fA-F0-9]{40}$'),
  amount_wei numeric(78, 0) not null check (amount_wei > 0),
  reason text,
  chain_id integer not null default 11155111,
  tx_hash text not null check (tx_hash ~ '^0x[a-fA-F0-9]{64}$'),
  log_index integer not null check (log_index >= 0),
  block_number bigint not null check (block_number >= 0),
  block_timestamp timestamptz,
  status public.tx_status not null default 'confirmed',
  created_at timestamptz not null default now(),
  constraint uq_withdrawals_chain_tx_log unique (chain_id, tx_hash, log_index)
);

create index if not exists idx_withdrawals_campaign_id on public.withdrawals(campaign_id);
create index if not exists idx_withdrawals_block_number on public.withdrawals(block_number desc);

-- ----------------------------------------------------------------------------
-- 8. notifications (in-app updates for students & admins)
-- ----------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  category text not null default 'general',
  link_path text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_id on public.notifications(user_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 9. audit_logs (admin-only immutable operational record)
-- ----------------------------------------------------------------------------
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created_at on public.audit_logs(created_at desc);
create index if not exists idx_audit_logs_entity on public.audit_logs(entity_type, entity_id);

-- ----------------------------------------------------------------------------
-- 10. indexer_checkpoints (tracks last safely indexed Sepolia block)
-- ----------------------------------------------------------------------------
create table if not exists public.indexer_checkpoints (
  id text primary key,
  chain_id integer not null,
  contract_address text not null check (contract_address ~ '^0x[a-fA-F0-9]{40}$'),
  last_indexed_block bigint not null default 0 check (last_indexed_block >= 0),
  updated_at timestamptz not null default now()
);
