-- Multi-role enhancements: trustee read-only, monthly checks, urgent notices,
-- site region visibility, regional task creation, improved task visibility for sites
--
-- PREREQUISITE: run 20260516995900_add_enum_values.sql first (or run it alone, then this file).

create type urgent_notice_status as enum (
  'open',
  'in_progress',
  'awaiting_feedback',
  'closed'
);

alter table profiles drop constraint if exists profiles_role_scope;

alter table profiles add constraint profiles_role_scope check (
  (role = 'uk_admin' and region_id is null and centre_id is null)
  or (role = 'trustee' and region_id is null and centre_id is null)
  or (role = 'region_manager' and region_id is not null and centre_id is null)
  or (role = 'site_manager' and centre_id is not null)
);

create table urgent_notices (
  id uuid primary key default gen_random_uuid(),
  centre_id uuid not null references centres(id) on delete cascade,
  title text not null,
  description text not null,
  due_date date,
  status urgent_notice_status not null default 'open',
  feedback_required boolean not null default true,
  feedback_text text,
  feedback_submitted_at timestamptz,
  feedback_submitted_by uuid references profiles(id) on delete set null,
  created_by uuid not null references profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  closed_at timestamptz,
  closed_by uuid references profiles(id) on delete set null
);

create index urgent_notices_centre_id_idx on urgent_notices(centre_id);
create index urgent_notices_status_idx on urgent_notices(status);

alter table urgent_notices enable row level security;

-- Regions: site managers see their centre's region
drop policy if exists regions_select on public.regions;

create policy regions_select on public.regions
  for select to authenticated
  using (
    auth_user_role() in ('uk_admin', 'trustee')
    or (auth_user_role() = 'region_manager' and id = auth_user_region_id())
    or (
      auth_user_role() = 'site_manager'
      and id in (
        select c.region_id from centres c where c.id = auth_user_centre_id()
      )
    )
  );

-- Centres, checks, concerns, tasks, documents, profiles: trustee read = UK-wide
drop policy if exists centres_select on public.centres;

create policy centres_select on public.centres
  for select to authenticated
  using (
    auth_user_role() in ('uk_admin', 'trustee')
    or (auth_user_role() = 'region_manager' and region_id = auth_user_region_id())
    or (auth_user_role() = 'site_manager' and id = auth_user_centre_id())
  );

drop policy if exists profiles_select on public.profiles;

create policy profiles_select on public.profiles
  for select to authenticated
  using (
    id = auth.uid()
    or auth_user_role() in ('uk_admin', 'trustee')
    or (
      auth_user_role() = 'region_manager'
      and region_id is not distinct from auth_user_region_id()
    )
    or (
      auth_user_role() = 'site_manager'
      and centre_id is not distinct from auth_user_centre_id()
    )
  );

drop policy if exists check_instances_select on public.check_instances;

create policy check_instances_select on public.check_instances
  for select to authenticated
  using (
    exists (
      select 1 from profiles p
      join centres c on c.id = check_instances.centre_id
      where p.id = auth.uid()
        and (
          p.role in ('uk_admin', 'trustee')
          or (p.role = 'region_manager' and c.region_id = p.region_id)
          or (p.role = 'site_manager' and p.centre_id = check_instances.centre_id)
        )
    )
  );

drop policy if exists tasks_select on public.tasks;

create policy tasks_select on public.tasks
  for select to authenticated
  using (
    exists (
      select 1 from profiles p
      where p.id = auth.uid()
        and (
          p.role in ('uk_admin', 'trustee')
          or (
            p.role = 'region_manager'
            and (
              tasks.region_id = p.region_id
              or tasks.centre_id in (select id from centres where region_id = p.region_id)
            )
          )
          or (
            p.role = 'site_manager'
            and (
              tasks.centre_id = p.centre_id
              or (
                tasks.region_id is not null
                and tasks.region_id in (
                  select c.region_id from centres c where c.id = p.centre_id
                )
              )
            )
          )
        )
    )
  );

drop policy if exists tasks_insert_uk on public.tasks;

create policy tasks_insert_management on public.tasks
  for insert to authenticated
  with check (
    created_by = auth.uid()
    and (
      auth_user_role() = 'uk_admin'
      or (
        auth_user_role() = 'region_manager'
        and (
          (
            centre_id is not null
            and centre_id in (
              select id from centres where region_id = auth_user_region_id()
            )
          )
          or region_id is not distinct from auth_user_region_id()
        )
      )
    )
  );

drop policy if exists concerns_select on public.concerns;

create policy concerns_select on public.concerns
  for select to authenticated
  using (
    exists (
      select 1 from profiles p
      join centres c on c.id = concerns.centre_id
      where p.id = auth.uid()
        and (
          p.role in ('uk_admin', 'trustee')
          or (p.role = 'region_manager' and c.region_id = p.region_id)
          or (p.role = 'site_manager' and p.centre_id = concerns.centre_id)
        )
    )
  );

drop policy if exists documents_select on public.documents;

create policy documents_select on public.documents
  for select to authenticated
  using (
    documents.centre_id is null and documents.region_id is null
    or exists (
      select 1 from profiles p
      where p.id = auth.uid()
        and (
          p.role in ('uk_admin', 'trustee')
          or (p.role = 'region_manager' and documents.region_id = p.region_id)
          or (p.role = 'site_manager' and documents.centre_id = p.centre_id)
          or (
            p.role = 'region_manager'
            and documents.centre_id in (
              select id from centres where region_id = p.region_id
            )
          )
        )
    )
  );

-- Urgent enforcement notices
create policy urgent_notices_select on public.urgent_notices
  for select to authenticated
  using (
    exists (
      select 1 from profiles p
      join centres c on c.id = urgent_notices.centre_id
      where p.id = auth.uid()
        and (
          p.role in ('uk_admin', 'trustee')
          or (p.role = 'region_manager' and c.region_id = p.region_id)
          or (p.role = 'site_manager' and p.centre_id = urgent_notices.centre_id)
        )
    )
  );

create policy urgent_notices_insert on public.urgent_notices
  for insert to authenticated
  with check (
    created_by = auth.uid()
    and (
      auth_user_role() = 'uk_admin'
      or (
        auth_user_role() = 'region_manager'
        and centre_id in (
          select id from centres where region_id = auth_user_region_id()
        )
      )
    )
  );

create policy urgent_notices_update_managers on public.urgent_notices
  for update to authenticated
  using (
    auth_user_role() = 'uk_admin'
    or (
      auth_user_role() = 'region_manager'
      and exists (
        select 1 from centres c
        where c.id = urgent_notices.centre_id
          and c.region_id = auth_user_region_id()
      )
    )
  )
  with check (
    auth_user_role() = 'uk_admin'
    or (
      auth_user_role() = 'region_manager'
      and exists (
        select 1 from centres c
        where c.id = urgent_notices.centre_id
          and c.region_id = auth_user_region_id()
      )
    )
  );

create policy urgent_notices_update_site on public.urgent_notices
  for update to authenticated
  using (
    auth_user_role() = 'site_manager'
    and centre_id = auth_user_centre_id()
  )
  with check (
    auth_user_role() = 'site_manager'
    and centre_id = auth_user_centre_id()
  );

-- Monthly check generation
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
  v_monthly_inserted int;
  v_overdue_marked int;
  v_week_start date;
  v_month_start date;
begin
  if auth.uid() is not null and auth_user_role() is distinct from 'uk_admin' then
    raise exception 'Only UK administrators can generate check instances';
  end if;

  v_week_start := date_trunc('week', target_date::timestamp)::date;
  v_month_start := date_trunc('month', target_date::timestamp)::date;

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

  with monthly_inserts as (
    insert into check_instances (template_id, centre_id, due_date, status)
    select t.id, c.id, v_month_start, 'pending'
    from check_templates t
    cross join centres c
    where t.is_active
      and t.applies_to_all_centres
      and t.frequency = 'monthly'
      and c.is_active
      and target_date = v_month_start
    on conflict (template_id, centre_id, due_date) do nothing
    returning 1
  )
  select count(*)::int into v_monthly_inserted from monthly_inserts;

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
    'month_start', v_month_start,
    'daily_created', v_daily_inserted,
    'weekly_created', v_weekly_inserted,
    'monthly_created', v_monthly_inserted,
    'overdue_marked', v_overdue_marked
  );
end;
$$;
