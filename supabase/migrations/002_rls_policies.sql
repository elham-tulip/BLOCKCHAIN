-- ============================================================================
-- Give2Learn — Migration 002: Row Level Security (RLS) Policies
--
-- Security principles:
-- 1. Deny by default: RLS is enabled on ALL 10 tables.
-- 2. Never trust frontend-supplied roles. Users CANNOT change their own role,
--    can_verify_campaigns, can_authorize_withdrawals, or is_active flag.
-- 3. Public visitors & donors need NO account to read approved/active/completed
--    campaigns and public blockchain ledger rows (donations/withdrawals).
-- 4. Student applications and document metadata are strictly private to the
--    owning student and authorized administrators.
-- 5. On-chain financial rows (donations, withdrawals, indexer_checkpoints) are
--    write-protected from normal users and written only by trusted server/admin
--    contexts.
-- ============================================================================

-- Helper functions executed with definer rights to avoid recursive RLS lookups
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role = 'admin'
      and is_active = true
  );
$$;

create or replace function public.can_verify_campaigns()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role = 'admin'
      and is_active = true
      and can_verify_campaigns = true
  );
$$;

create or replace function public.can_authorize_withdrawals()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role = 'admin'
      and is_active = true
      and can_authorize_withdrawals = true
  );
$$;

-- Prevent non-admin users from escalating their own role or privilege flags
create or replace function public.protect_profile_privileges()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Allow direct SQL Editor / postgres / service_role administration
  if current_user in ('postgres', 'service_role') or auth.uid() is null then
    return new;
  end if;

  if not public.is_admin() then
    if new.role is distinct from old.role then
      raise exception 'Forbidden: users cannot change their own role.';
    end if;
    if new.can_verify_campaigns is distinct from old.can_verify_campaigns then
      raise exception 'Forbidden: users cannot modify verification privileges.';
    end if;
    if new.can_authorize_withdrawals is distinct from old.can_authorize_withdrawals then
      raise exception 'Forbidden: users cannot modify withdrawal privileges.';
    end if;
    if new.is_active is distinct from old.is_active then
      raise exception 'Forbidden: users cannot modify account status.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_profile_privileges on public.profiles;
create trigger trg_protect_profile_privileges
  before update on public.profiles
  for each row execute function public.protect_profile_privileges();

-- Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.student_applications enable row level security;
alter table public.campaigns enable row level security;
alter table public.campaign_documents enable row level security;
alter table public.verifications enable row level security;
alter table public.donations enable row level security;
alter table public.withdrawals enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;
alter table public.indexer_checkpoints enable row level security;

-- ----------------------------------------------------------------------------
-- 1. profiles
-- ----------------------------------------------------------------------------
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- No public INSERT policy: rows are created securely by auth trigger (004_auth_trigger.sql).
-- No public DELETE policy.

-- ----------------------------------------------------------------------------
-- 2. student_applications (STRICTLY PRIVATE)
-- ----------------------------------------------------------------------------
drop policy if exists "applications_select_own_or_admin" on public.student_applications;
create policy "applications_select_own_or_admin"
  on public.student_applications for select
  using (auth.uid() = student_id or public.is_admin());

drop policy if exists "applications_insert_student_own" on public.student_applications;
create policy "applications_insert_student_own"
  on public.student_applications for insert
  with check (
    auth.uid() = student_id
    and status in ('draft', 'submitted')
  );

drop policy if exists "applications_update_student_own" on public.student_applications;
create policy "applications_update_student_own"
  on public.student_applications for update
  using (
    auth.uid() = student_id
    and status in ('draft', 'info_requested')
  )
  with check (
    auth.uid() = student_id
    and status in ('draft', 'submitted')
  );

drop policy if exists "applications_update_verifier_admin" on public.student_applications;
create policy "applications_update_verifier_admin"
  on public.student_applications for update
  using (public.can_verify_campaigns())
  with check (public.can_verify_campaigns());

-- ----------------------------------------------------------------------------
-- 3. campaigns
-- ----------------------------------------------------------------------------
-- Public visitors & donors can see approved/active/completed campaigns without login.
drop policy if exists "campaigns_select_public_approved" on public.campaigns;
create policy "campaigns_select_public_approved"
  on public.campaigns for select
  using (
    status in ('approved', 'active', 'completed')
    or auth.uid() = created_by
    or public.is_admin()
  );

-- Students can create draft individual campaigns only.
drop policy if exists "campaigns_insert_student_draft" on public.campaigns;
create policy "campaigns_insert_student_draft"
  on public.campaigns for insert
  with check (
    auth.uid() = created_by
    and campaign_type = 'individual'
    and status in ('draft', 'pending_review')
    and is_verified = false
  );

-- Admins can create university-wide or managed campaigns.
drop policy if exists "campaigns_insert_admin" on public.campaigns;
create policy "campaigns_insert_admin"
  on public.campaigns for insert
  with check (public.is_admin());

-- Students may edit only their own unapproved drafts / info_requested campaigns.
drop policy if exists "campaigns_update_owner_draft" on public.campaigns;
create policy "campaigns_update_owner_draft"
  on public.campaigns for update
  using (
    auth.uid() = created_by
    and status in ('draft', 'info_requested')
  )
  with check (
    auth.uid() = created_by
    and status in ('draft', 'pending_review')
    and is_verified = false
  );

-- Only verifier admins can approve/reject/suspend campaigns.
drop policy if exists "campaigns_update_verifier_admin" on public.campaigns;
create policy "campaigns_update_verifier_admin"
  on public.campaigns for update
  using (public.can_verify_campaigns())
  with check (public.can_verify_campaigns());

-- ----------------------------------------------------------------------------
-- 4. campaign_documents (STRICTLY PRIVATE metadata)
-- ----------------------------------------------------------------------------
drop policy if exists "documents_select_own_or_admin" on public.campaign_documents;
create policy "documents_select_own_or_admin"
  on public.campaign_documents for select
  using (auth.uid() = owner_id or public.is_admin());

drop policy if exists "documents_insert_own" on public.campaign_documents;
create policy "documents_insert_own"
  on public.campaign_documents for insert
  with check (auth.uid() = owner_id);

drop policy if exists "documents_delete_own_or_admin" on public.campaign_documents;
create policy "documents_delete_own_or_admin"
  on public.campaign_documents for delete
  using (auth.uid() = owner_id or public.is_admin());

-- ----------------------------------------------------------------------------
-- 5. verifications (owner can read decisions on their own records; admin full)
-- ----------------------------------------------------------------------------
drop policy if exists "verifications_select_admin_or_owner" on public.verifications;
create policy "verifications_select_admin_or_owner"
  on public.verifications for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.student_applications sa
      where sa.id = verifications.application_id and sa.student_id = auth.uid()
    )
    or exists (
      select 1 from public.campaigns c
      where c.id = verifications.campaign_id and c.created_by = auth.uid()
    )
  );

drop policy if exists "verifications_insert_verifier_admin" on public.verifications;
create policy "verifications_insert_verifier_admin"
  on public.verifications for insert
  with check (public.can_verify_campaigns() and verifier_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 6. donations (PUBLIC READ for transparency; NO client INSERT/UPDATE/DELETE)
-- ----------------------------------------------------------------------------
drop policy if exists "donations_select_public" on public.donations;
create policy "donations_select_public"
  on public.donations for select
  using (true);

-- ----------------------------------------------------------------------------
-- 7. withdrawals (PUBLIC READ for transparency; NO client INSERT/UPDATE/DELETE)
-- ----------------------------------------------------------------------------
drop policy if exists "withdrawals_select_public" on public.withdrawals;
create policy "withdrawals_select_public"
  on public.withdrawals for select
  using (true);

-- ----------------------------------------------------------------------------
-- 8. notifications (private per user)
-- ----------------------------------------------------------------------------
drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own"
  on public.notifications for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "notifications_update_own_read" on public.notifications;
create policy "notifications_update_own_read"
  on public.notifications for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "notifications_insert_admin" on public.notifications;
create policy "notifications_insert_admin"
  on public.notifications for insert
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 9. audit_logs (ADMIN READ/INSERT ONLY — immutable, no update/delete)
-- ----------------------------------------------------------------------------
drop policy if exists "audit_logs_select_admin" on public.audit_logs;
create policy "audit_logs_select_admin"
  on public.audit_logs for select
  using (public.is_admin());

drop policy if exists "audit_logs_insert_admin" on public.audit_logs;
create policy "audit_logs_insert_admin"
  on public.audit_logs for insert
  with check (public.is_admin() and actor_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 10. indexer_checkpoints (ADMIN READ ONLY; written by backend indexer)
-- ----------------------------------------------------------------------------
drop policy if exists "checkpoints_select_admin" on public.indexer_checkpoints;
create policy "checkpoints_select_admin"
  on public.indexer_checkpoints for select
  using (public.is_admin());
