# Go-live checklist

Run these **once** in Supabase SQL Editor, in order:

1. `supabase/migrations/20260516000000_initial_schema.sql`
2. `supabase/migrations/20260516120000_fix_profiles_rls_recursion.sql`
3. `supabase/migrations/20260516140000_check_generation_and_centre_import.sql`
4. `supabase/migrations/20260516150000_launch_tasks_documents_storage.sql`

## Environment (production)

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
CRON_SECRET=                          # optional: daily auto-generate checks
SUPABASE_SERVICE_ROLE_KEY=            # required if using cron API
```

## After deploy — in the app (UK admin)

1. Create auth users + `profiles` rows (or use setup page guidance).
2. **Import centres** — CSV upload.
3. **Schedule checks** — Generate checks for today.
4. **Create tasks** (optional) — assign to centres/regions.
5. Site managers: complete checks, raise concerns, upload documents.

## Optional automation

Vercel Cron calls `/api/cron/generate-checks` daily (see `vercel.json`). Set `CRON_SECRET` and `SUPABASE_SERVICE_ROLE_KEY` in Vercel env vars.

## Region codes (seeded)

`LSE`, `SW`, `MID`, `NW`, `NEY`, `SCT`, `WLS`, `NI` — adjust in DB if your org uses different names.
