-- SaaS: organizations, subscription plans, coupons, marketing, billing metadata
-- Prerequisite: 20260517995800_add_platform_admin_enum.sql committed

create type subscription_status as enum (
  'trialing',
  'active',
  'past_due',
  'canceled',
  'incomplete'
);

create type email_campaign_status as enum ('draft', 'scheduled', 'sent', 'cancelled');

create table organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  plan_code text not null default 'starter',
  subscription_status subscription_status not null default 'incomplete',
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  trial_ends_at timestamptz,
  current_period_end timestamptz,
  billing_email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index organizations_stripe_customer_idx on organizations(stripe_customer_id);
create index organizations_plan_code_idx on organizations(plan_code);

create table subscription_plans (
  code text primary key,
  name text not null,
  description text,
  price_monthly_gbp int not null,
  stripe_price_id text,
  max_centres int,
  max_users int,
  features jsonb not null default '[]'::jsonb,
  sort_order int not null default 0,
  is_active boolean not null default true
);

create table coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  description text,
  percent_off int check (percent_off is null or (percent_off > 0 and percent_off <= 100)),
  amount_off_gbp int check (amount_off_gbp is null or amount_off_gbp > 0),
  stripe_coupon_id text,
  max_redemptions int,
  redemption_count int not null default 0,
  valid_from timestamptz default now(),
  valid_until timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint coupons_discount_check check (
    percent_off is not null or amount_off_gbp is not null
  )
);

create table email_campaigns (
  id uuid primary key default gen_random_uuid(),
  subject text not null,
  body_html text not null,
  body_text text,
  status email_campaign_status not null default 'draft',
  audience text not null default 'all_customers',
  scheduled_for timestamptz,
  sent_at timestamptz,
  recipient_count int not null default 0,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table saas_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete set null,
  event_type text not null,
  payload jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index saas_events_org_idx on saas_events(organization_id);
create index saas_events_type_idx on saas_events(event_type);

-- Link existing app data to organizations
alter table profiles add column if not exists organization_id uuid references organizations(id) on delete cascade;

alter table profiles drop constraint if exists profiles_role_scope;

alter table profiles add constraint profiles_role_scope check (
  (role = 'platform_admin' and region_id is null and centre_id is null)
  or (role = 'uk_admin' and region_id is null and centre_id is null)
  or (role = 'trustee' and region_id is null and centre_id is null)
  or (role = 'region_manager' and region_id is not null and centre_id is null)
  or (role = 'site_manager' and centre_id is not null)
);

alter table regions add column if not exists organization_id uuid references organizations(id) on delete cascade;
alter table centres add column if not exists organization_id uuid references organizations(id) on delete cascade;

-- Default org for existing single-tenant data
insert into organizations (name, slug, plan_code, subscription_status, billing_email)
values ('Default Organisation', 'default', 'enterprise', 'active', 'admin@example.com')
on conflict (slug) do nothing;

update profiles
set organization_id = (select id from organizations where slug = 'default' limit 1)
where organization_id is null and role <> 'platform_admin';

update regions
set organization_id = (select id from organizations where slug = 'default' limit 1)
where organization_id is null;

update centres
set organization_id = (select id from organizations where slug = 'default' limit 1)
where organization_id is null;

-- Seed plans (GBP/month — competitive UK multi-site H&S SaaS)
insert into subscription_plans (code, name, description, price_monthly_gbp, max_centres, max_users, features, sort_order) values
  (
    'starter',
    'Starter',
    'Small groups getting off paper checklists',
    49,
    15,
    5,
    '["Daily & weekly checks","Concern logging","Document storage","Email support"]'::jsonb,
    10
  ),
  (
    'growth',
    'Growth',
    'Regional operators with dozens of sites',
    129,
    75,
    25,
    '["Everything in Starter","Urgent enforcement notices","PDF & CSV reports","Regional task assignment","Bulk centre import"]'::jsonb,
    20
  ),
  (
    'enterprise',
    'Enterprise',
    'UK-wide programmes and trustee governance',
    249,
    null,
    null,
    '["Everything in Growth","Unlimited centres","Trustee read-only access","Bulk user import","Priority support","Custom onboarding"]'::jsonb,
    30
  )
on conflict (code) do update set
  name = excluded.name,
  description = excluded.description,
  price_monthly_gbp = excluded.price_monthly_gbp,
  max_centres = excluded.max_centres,
  max_users = excluded.max_users,
  features = excluded.features,
  sort_order = excluded.sort_order;

alter table organizations enable row level security;
alter table subscription_plans enable row level security;
alter table coupons enable row level security;
alter table email_campaigns enable row level security;
alter table saas_events enable row level security;

-- Plans: public read
create policy subscription_plans_select on subscription_plans
  for select to authenticated, anon using (is_active = true);

-- Organizations: members read own org; platform admin reads all
create policy organizations_select on organizations
  for select to authenticated
  using (
    auth_user_role() = 'platform_admin'
    or id in (select organization_id from profiles where id = auth.uid())
  );

create policy organizations_update_platform on organizations
  for update to authenticated
  using (auth_user_role() = 'platform_admin')
  with check (auth_user_role() = 'platform_admin');

-- Coupons: platform admin full; anon/authenticated validate active codes only via service role in API
create policy coupons_select_active on coupons
  for select to authenticated
  using (is_active = true and auth_user_role() = 'platform_admin');

create policy coupons_all_platform on coupons
  for all to authenticated
  using (auth_user_role() = 'platform_admin')
  with check (auth_user_role() = 'platform_admin');

-- Email campaigns: platform admin only
create policy email_campaigns_platform on email_campaigns
  for all to authenticated
  using (auth_user_role() = 'platform_admin')
  with check (auth_user_role() = 'platform_admin');

-- SaaS events: platform admin
create policy saas_events_platform on saas_events
  for all to authenticated
  using (auth_user_role() = 'platform_admin')
  with check (auth_user_role() = 'platform_admin');

-- Anon can read plans on marketing site
create policy subscription_plans_anon on subscription_plans
  for select to anon using (is_active = true);

grant select on subscription_plans to anon;
