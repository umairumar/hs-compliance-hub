# HS Compliance Hub

UK health & safety compliance across **105+ centres**, with rollup reporting at **site → region → UK** levels.

## Features

| Area | Status |
|------|--------|
| Role-based access (UK, regional, site, trustee read-only) | Done |
| UK user management (create, edit email, reset password, delete) | Done — **Users** (needs service role key) |
| Bulk site logins from CSV | Done — **Users → Bulk import CSV** |
| Bulk centre CSV import | Done — **Import centres** |
| Editable check templates (daily / weekly / monthly) | Done — **Check templates** |
| Daily / weekly / monthly check generation | Done — **Schedule checks** + optional cron |
| Mark checks complete (site) | Done |
| Raise & triage concerns (site raises) | Done |
| Tasks (UK + region assign; site completes) | Done |
| Urgent enforcement notices + site feedback | Done — **Urgent notices** |
| Reports, CSV & PDF export (UK + trustees) | Done — **Reports** |
| Document upload & download | Done — `hs-documents` bucket |
| Regions & centres directory | Done |

## Stack

- **Next.js 15** + TypeScript + Tailwind CSS
- **Supabase** — Auth, Postgres, RLS, Storage

## Local development

```bash
npm install
cp .env.example .env.local   # add Supabase keys
npm run dev
```

See **[GO-LIVE.md](./GO-LIVE.md)** for Supabase migrations and production setup.

## Organisation model

```
UK Admin
  └── Regions
        └── Centres (105+)
              └── Site manager
```

## Licence

Private — internal use for your organisation.
