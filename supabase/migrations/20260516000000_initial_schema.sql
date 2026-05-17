-- HS Compliance Hub — initial skeleton schema
-- UK H&S multi-site tracking: UK → Region → Centre hierarchy

create extension if not exists "pgcrypto";

-- Enums
create type user_role as enum ('uk_admin', 'region_manager', 'site_manager');
create type check_frequency as enum ('daily', 'weekly');
create type check_status as enum ('pending', 'completed', 'overdue', 'skipped');
create type concern_status as enum ('open', 'in_review', 'resolved', 'closed');
create type concern_priority as enum ('low', 'medium', 'high', 'critical');
create type task_status as enum ('open', 'in_progress', 'completed', 'cancelled');

-- Organisation structure
create table regions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  created_at timestamptz not null default now()
);

create table centres (
  id uuid primary key default gen_random_uuid(),
  region_id uuid not null references regions(id) on delete restrict,
  name text not null,
  code text not null unique,
  address_line1 text,
  city text,
  postcode text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index centres_region_id_idx on centres(region_id);
create index centres_is_active_idx on centres(is_active);

-- User profiles (linked to auth.users)
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  role user_role not null,
  region_id uuid references regions(id) on delete set null,
  centre_id uuid references centres(id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_role_scope check (
    (role = 'uk_admin' and region_id is null and centre_id is null)
    or (role = 'region_manager' and region_id is not null and centre_id is null)
    or (role = 'site_manager' and centre_id is not null)
  )
);

create index profiles_role_idx on profiles(role);
create index profiles_region_id_idx on profiles(region_id);
create index profiles_centre_id_idx on profiles(centre_id);

-- Reusable check templates (daily / weekly)
create table check_templates (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  frequency check_frequency not null,
  uk_standard_ref text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  applies_to_all_centres boolean not null default true,
  created_at timestamptz not null default now()
);

-- Scheduled check instances per centre
create table check_instances (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references check_templates(id) on delete restrict,
  centre_id uuid not null references centres(id) on delete cascade,
  due_date date not null,
  status check_status not null default 'pending',
  completed_at timestamptz,
  completed_by uuid references profiles(id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  unique (template_id, centre_id, due_date)
);

create index check_instances_centre_due_idx on check_instances(centre_id, due_date);
create index check_instances_status_idx on check_instances(status);

-- Ad-hoc tasks / asks from management
create table tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  centre_id uuid references centres(id) on delete cascade,
  region_id uuid references regions(id) on delete cascade,
  assigned_to uuid references profiles(id) on delete set null,
  created_by uuid not null references profiles(id) on delete restrict,
  status task_status not null default 'open',
  due_date date,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint tasks_scope check (centre_id is not null or region_id is not null)
);

create index tasks_centre_id_idx on tasks(centre_id);
create index tasks_status_idx on tasks(status);

-- Concerns raised by centres
create table concerns (
  id uuid primary key default gen_random_uuid(),
  centre_id uuid not null references centres(id) on delete cascade,
  raised_by uuid not null references profiles(id) on delete restrict,
  title text not null,
  description text not null,
  priority concern_priority not null default 'medium',
  status concern_status not null default 'open',
  resolved_at timestamptz,
  resolved_by uuid references profiles(id) on delete set null,
  resolution_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index concerns_centre_id_idx on concerns(centre_id);
create index concerns_status_idx on concerns(status);

-- Electronic folder — document metadata (files in Supabase Storage)
create table documents (
  id uuid primary key default gen_random_uuid(),
  centre_id uuid references centres(id) on delete cascade,
  region_id uuid references regions(id) on delete cascade,
  uploaded_by uuid not null references profiles(id) on delete restrict,
  title text not null,
  category text not null default 'general',
  storage_path text not null,
  file_name text not null,
  mime_type text,
  file_size_bytes bigint,
  uk_standard_ref text,
  created_at timestamptz not null default now(),
  constraint documents_scope check (
    (centre_id is not null and region_id is null)
    or (centre_id is null and region_id is not null)
    or (centre_id is null and region_id is null)
  )
);

create index documents_centre_id_idx on documents(centre_id);
create index documents_category_idx on documents(category);

-- Helpers: read current user's scope without RLS recursion (SECURITY DEFINER)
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

create or replace function public.current_profile()
returns profiles
language sql
stable
security definer
set search_path = public
as $$
  select * from public.profiles where id = auth.uid() limit 1;
$$;

-- RLS
alter table regions enable row level security;
alter table centres enable row level security;
alter table profiles enable row level security;
alter table check_templates enable row level security;
alter table check_instances enable row level security;
alter table tasks enable row level security;
alter table concerns enable row level security;
alter table documents enable row level security;

-- Regions: UK admin sees all; region managers see own; site managers see own region
create policy regions_select on regions for select to authenticated using (
  exists (
    select 1 from profiles p where p.id = auth.uid() and (
      p.role = 'uk_admin'
      or (p.role = 'region_manager' and p.region_id = regions.id)
      or (p.role = 'site_manager' and p.region_id = regions.id)
    )
  )
);

create policy regions_all_uk on regions for all to authenticated using (
  exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'uk_admin')
);

-- Centres
create policy centres_select on centres for select to authenticated using (
  exists (
    select 1 from profiles p where p.id = auth.uid() and (
      p.role = 'uk_admin'
      or (p.role = 'region_manager' and p.region_id = centres.region_id)
      or (p.role = 'site_manager' and p.centre_id = centres.id)
    )
  )
);

create policy centres_all_uk on centres for all to authenticated using (
  exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'uk_admin')
);

-- Profiles: users see own row; managers see scope (no self-referencing subquery)
create policy profiles_select on profiles for select to authenticated using (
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

create policy profiles_update_self on profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- Check templates: readable by all authenticated; writable by UK admin
create policy check_templates_select on check_templates for select to authenticated using (true);

create policy check_templates_write on check_templates for all to authenticated using (
  exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'uk_admin')
);

-- Check instances
create policy check_instances_select on check_instances for select to authenticated using (
  exists (
    select 1 from profiles p
    join centres c on c.id = check_instances.centre_id
    where p.id = auth.uid() and (
      p.role = 'uk_admin'
      or (p.role = 'region_manager' and c.region_id = p.region_id)
      or (p.role = 'site_manager' and p.centre_id = check_instances.centre_id)
    )
  )
);

create policy check_instances_update_site on check_instances for update to authenticated using (
  exists (
    select 1 from profiles p
    where p.id = auth.uid() and p.role = 'site_manager' and p.centre_id = check_instances.centre_id
  )
);

-- Tasks
create policy tasks_select on tasks for select to authenticated using (
  exists (
    select 1 from profiles p where p.id = auth.uid() and (
      p.role = 'uk_admin'
      or (p.role = 'region_manager' and (tasks.region_id = p.region_id or tasks.centre_id in (
        select id from centres where region_id = p.region_id
      )))
      or (p.role = 'site_manager' and tasks.centre_id = p.centre_id)
    )
  )
);

-- Concerns
create policy concerns_select on concerns for select to authenticated using (
  exists (
    select 1 from profiles p
    join centres c on c.id = concerns.centre_id
    where p.id = auth.uid() and (
      p.role = 'uk_admin'
      or (p.role = 'region_manager' and c.region_id = p.region_id)
      or (p.role = 'site_manager' and p.centre_id = concerns.centre_id)
    )
  )
);

create policy concerns_insert_site on concerns for insert to authenticated with check (
  exists (
    select 1 from profiles p
    where p.id = auth.uid() and p.role = 'site_manager' and p.centre_id = concerns.centre_id
      and concerns.raised_by = auth.uid()
  )
);

create policy concerns_update_managers on concerns for update to authenticated using (
  exists (
    select 1 from profiles p
    join centres c on c.id = concerns.centre_id
    where p.id = auth.uid() and (
      p.role = 'uk_admin'
      or (p.role = 'region_manager' and c.region_id = p.region_id)
    )
  )
);

-- Documents
create policy documents_select on documents for select to authenticated using (
  documents.centre_id is null and documents.region_id is null
  or exists (
    select 1 from profiles p where p.id = auth.uid() and (
      p.role = 'uk_admin'
      or (p.role = 'region_manager' and documents.region_id = p.region_id)
      or (p.role = 'site_manager' and documents.centre_id = p.centre_id)
      or (p.role = 'region_manager' and documents.centre_id in (
        select id from centres where region_id = p.region_id
      ))
    )
  )
);

-- Seed: UK regions (customise to your org)
insert into regions (name, code) values
  ('London & South East', 'LSE'),
  ('South West', 'SW'),
  ('Midlands', 'MID'),
  ('North West', 'NW'),
  ('North East & Yorkshire', 'NEY'),
  ('Scotland', 'SCT'),
  ('Wales', 'WLS'),
  ('Northern Ireland', 'NI');

-- Seed: example daily/weekly check templates
insert into check_templates (title, description, frequency, uk_standard_ref, sort_order) values
  ('Fire exits clear and accessible', 'Walk all escape routes; report blockages immediately.', 'daily', 'RRFSO 2005', 10),
  ('First aid kit stocked', 'Verify contents against checklist; log shortages.', 'weekly', 'HSE First aid', 20),
  ('Accident book available', 'Confirm accident book is on site and accessible.', 'weekly', 'RIDDOR', 30),
  ('COSHH storage inspection', 'Check labels, segregation, and spill kits.', 'weekly', 'COSHH 2002', 40),
  ('Kitchen / food hygiene temps', 'Record fridge/freezer temperatures where applicable.', 'daily', 'Food Safety Act', 50);
