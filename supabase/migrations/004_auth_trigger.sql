-- ============================================================================
-- Give2Learn — Migration 004: Safe Auth User -> Profile Trigger
--
-- Security rule:
-- - Administrators CANNOT register publicly or self-assign 'admin'.
-- - Any metadata 'role' value sent from the frontend is ignored for 'admin'.
-- - New public registrations default to 'student' (donors & public visitors
--   do not need an account and connect MetaMask directly to donate).
-- ============================================================================

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_name text;
  requested_university text;
begin
  requested_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), '');
  requested_university := nullif(trim(new.raw_user_meta_data ->> 'university'), '');

  insert into public.profiles (
    id,
    email,
    full_name,
    role,
    university,
    can_verify_campaigns,
    can_authorize_withdrawals
  )
  values (
    new.id,
    new.email,
    requested_name,
    'student', -- Hard-locked: NEVER trust client-supplied 'admin' role
    requested_university,
    false,
    false
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();
