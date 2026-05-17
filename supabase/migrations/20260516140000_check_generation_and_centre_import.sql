-- Check generation (daily / weekly) + mark overdue
-- Callable by UK admin (authenticated) or service role (cron with no auth.uid)

create or replace function public.generate_check_instances(
  target_date date default (timezone('Europe/London', now()))::date
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_daily_inserted int;
  v_weekly_inserted int;
  v_overdue_marked int;
  v_week_start date;
begin
  if auth.uid() is not null and auth_user_role() is distinct from 'uk_admin' then
    raise exception 'Only UK administrators can generate check instances';
  end if;

  -- ISO week starts Monday
  v_week_start := date_trunc('week', target_date::timestamp)::date;

  with daily_inserts as (
    insert into check_instances (template_id, centre_id, due_date, status)
    select t.id, c.id, target_date, 'pending'
    from check_templates t
    cross join centres c
    where t.is_active
      and t.applies_to_all_centres
      and t.frequency = 'daily'
      and c.is_active
    on conflict (template_id, centre_id, due_date) do nothing
    returning 1
  )
  select count(*)::int into v_daily_inserted from daily_inserts;

  with weekly_inserts as (
    insert into check_instances (template_id, centre_id, due_date, status)
    select t.id, c.id, v_week_start, 'pending'
    from check_templates t
    cross join centres c
    where t.is_active
      and t.applies_to_all_centres
      and t.frequency = 'weekly'
      and c.is_active
    on conflict (template_id, centre_id, due_date) do nothing
    returning 1
  )
  select count(*)::int into v_weekly_inserted from weekly_inserts;

  with overdue_updates as (
    update check_instances
    set status = 'overdue'
    where status = 'pending'
      and due_date < (timezone('Europe/London', now()))::date
    returning 1
  )
  select count(*)::int into v_overdue_marked from overdue_updates;

  return jsonb_build_object(
    'target_date', target_date,
    'week_start', v_week_start,
    'daily_created', v_daily_inserted,
    'weekly_created', v_weekly_inserted,
    'overdue_marked', v_overdue_marked
  );
end;
$$;

revoke all on function public.generate_check_instances(date) from public;
grant execute on function public.generate_check_instances(date) to authenticated;
grant execute on function public.generate_check_instances(date) to service_role;

-- Centres: explicit UK admin manage policy (insert needs WITH CHECK)
drop policy if exists centres_all_uk on public.centres;

create policy centres_manage_uk on public.centres
  for all to authenticated
  using (auth_user_role() = 'uk_admin')
  with check (auth_user_role() = 'uk_admin');
