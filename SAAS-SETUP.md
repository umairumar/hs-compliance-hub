# SaaS setup (invoice billing)

Online card payments are **not** used. Customers sign up on `/pricing`, choose a plan, and are billed by **monthly invoice** (bank transfer).

## 1. Supabase migrations

Run in SQL Editor, in order:

1. `20260517995800_add_platform_admin_enum.sql` — alone, then commit
2. `20260518000000_saas_platform.sql`

## 2. Environment variables

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=   # required for public signup on /pricing
```

Optional email marketing:

```env
RESEND_API_KEY=
RESEND_FROM_EMAIL=HS Compliance Hub <hello@yourdomain.com>
```

## 3. Platform admin

```sql
update profiles
set role = 'platform_admin', organization_id = null, region_id = null, centre_id = null
where email = 'you@yourcompany.com';
```

Sign in → `/platform` (SaaS admin).

## 4. Customer signup flow

1. Home → **Get started** → `/pricing`
2. Pick a plan → fill organisation details + password
3. Account + organisation created immediately
4. Monthly invoices sent manually (Xero, QuickBooks, email)

## 5. Platform admin areas

| Page | Purpose |
|------|---------|
| Overview | MRR estimate, customer counts |
| Customers | All organisations |
| Billing & invoicing | Plan revenue + billing emails |
| Coupons | Discount codes for sales |
| Email marketing | Campaigns to customers (Resend optional) |

## 6. Plans (GBP/month, invoiced)

| Plan | Price | Centres |
|------|-------|---------|
| Starter | £49 | 15 |
| Growth | £129 | 75 |
| Enterprise | £249 | Unlimited |
