-- ============================================================================
-- Give2Learn — Manual Owner-Only Admin Promotion Script
-- Run this ONLY in the Supabase Dashboard SQL Editor as the project owner.
--
-- Why?
-- Administrators cannot register publicly or assign themselves admin privileges.
-- First create the account in Supabase Auth (Dashboard -> Authentication -> Users),
-- then run this query to promote that specific email.
--
-- Note the separation of controls:
-- - can_verify_campaigns = true  -> review applications, approve/reject campaigns
-- - can_authorize_withdrawals = true -> authorize treasury withdrawals
-- You can grant these to the same owner account or to separate admin accounts.
-- ============================================================================

update public.profiles
set
  role = 'admin',
  can_verify_campaigns = true,
  can_authorize_withdrawals = true,
  is_active = true
where email = 'REPLACE_WITH_ADMIN_EMAIL@example.com';

-- Verify the result:
select id, email, role, can_verify_campaigns, can_authorize_withdrawals, is_active
from public.profiles
where email = 'REPLACE_WITH_ADMIN_EMAIL@example.com';
