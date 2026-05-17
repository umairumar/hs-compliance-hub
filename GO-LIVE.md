# Go-live checklist

Run these **once** in Supabase SQL Editor, in order:

1. `supabase/migrations/20260516000000_initial_schema.sql`
2. `supabase/migrations/20260516120000_fix_profiles_rls_recursion.sql`
3. `supabase/migrations/20260516140000_check_generation_and_centre_import.sql`
4. `supabase/migrations/20260516150000_launch_tasks_documents_storage.sql`
5. `supabase/migrations/20260516995900_add_enum_values.sql` — **run first**, then commit
6. `supabase/migrations/20260517000000_roles_notices_reports.sql` — trustee role, urgent notices, monthly checks, user/task fixes

## Environment (production)

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
CRON_SECRET=                          # optional: daily auto-generate checks
SUPABASE_SERVICE_ROLE_KEY=            # required for cron API and in-app user management
```

Set these in **Vercel → Project → Settings → Environment Variables** for **Production** (and Preview if you use preview URLs). Then **Redeploy** — Next.js bakes `NEXT_PUBLIC_*` into the client bundle at build time; changing env vars without redeploying leaves sign-in stuck on “Signing in…”.

### Supabase Auth URLs (required for Vercel)

In **Supabase → Authentication → URL configuration**:

- **Site URL:** your Vercel URL, e.g. `https://your-app.vercel.app`
- **Redirect URLs:** add the same URL and `https://your-app.vercel.app/**`

Use the **same** Supabase project as local `.env.local` (same URL and anon key). A mismatch causes “user not found” or endless sign-in.

### Vercel works locally but not in production — checklist

1. **Push latest code** to GitHub and let Vercel redeploy (login timeout + env checks must be in the deployed build).
2. **Environment variables** — Vercel → Settings → Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL` — copy from `.env.local` (no trailing spaces)
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — copy from `.env.local`
   - Enable for **Production** (and **Preview** if you use preview URLs)
3. **Redeploy** after saving env vars (Deployments → ⋮ → Redeploy). Required for `NEXT_PUBLIC_*`.
4. **Health check** — open `https://YOUR-APP.vercel.app/api/health`
   - `"ok": false` → env vars missing on Vercel or deploy happened before they were set → fix env, redeploy
   - `"ok": true` and `supabaseHost` matches your Supabase project → env is fine; fix Auth URLs (step 5) or cookies
5. **Supabase Auth URLs** — must include your exact Vercel URL (see above).
6. **Same user** — user must exist in the Supabase project tied to that `supabaseHost` (Authentication → Users).

## After deploy — in the app (UK admin)

1. Create auth users + `profiles` rows (or use setup page guidance).
2. **Import centres** — CSV upload.
3. **Schedule checks** — Generate checks for today.
4. **Create tasks** (optional) — assign to centres/regions.
5. Site managers: complete checks, raise concerns, upload documents.
6. **Bulk site logins** — **Users → Bulk import CSV** (after centres are imported). Example: `scripts/bulk-import-users.example.csv`.
7. **Trustees** — create user with role `trustee` for read-only **Reports** + drill-down.

## Optional automation

Vercel Cron calls `/api/cron/generate-checks` daily (see `vercel.json`). Set `CRON_SECRET` and `SUPABASE_SERVICE_ROLE_KEY` in Vercel env vars.

## Region codes (seeded)

`LSE`, `SW`, `MID`, `NW`, `NEY`, `SCT`, `WLS`, `NI` — adjust in DB if your org uses different names.
