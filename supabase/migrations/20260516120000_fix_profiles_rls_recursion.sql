-- Fix: "infinite recursion detected in policy for relation profiles"
-- Cause: profiles_select policy queried profiles inside its own USING clause.
-- Fix: read the current user's role/scope via SECURITY DEFINER helpers (bypass RLS).

create or replace function public.auth_user_role()
returns user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid() limit 1;
$$;

create or replace function public.auth_user_region_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select region_id from public.profiles where id = auth.uid() limit 1;
$$;

create or replace function public.auth_user_centre_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select centre_id from public.profiles where id = auth.uid() limit 1;
$$;

revoke all on function public.auth_user_role() from public;
revoke all on function public.auth_user_region_id() from public;
revoke all on function public.auth_user_centre_id() from public;

grant execute on function public.auth_user_role() to authenticated;
grant execute on function public.auth_user_region_id() to authenticated;
grant execute on function public.auth_user_centre_id() to authenticated;

drop policy if exists profiles_select on public.profiles;

create policy profiles_select on public.profiles
  for select to authenticated
  using (
    id = auth.uid()
    or auth_user_role() = 'uk_admin'
    or (
      auth_user_role() = 'region_manager'
      and region_id is not distinct from auth_user_region_id()
    )
    or (
      auth_user_role() = 'site_manager'
      and centre_id is not distinct from auth_user_centre_id()
    )
  );
