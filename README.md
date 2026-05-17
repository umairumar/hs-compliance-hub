# HS Compliance Hub

UK health & safety compliance across **105+ centres**, with rollup reporting at **site → region → UK** levels.

## Features

| Area | Status |
|------|--------|
| Role-based access (UK admin, regional manager, site manager) | Done |
| Bulk centre CSV import | Done — **Import centres** |
| Daily / weekly check generation | Done — **Schedule checks** + optional cron |
| Mark checks complete (site) | Done |
| Raise & triage concerns | Done |
| Tasks (create, update status) | Done |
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
