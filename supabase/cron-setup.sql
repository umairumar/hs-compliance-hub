-- Optional: run in Supabase SQL Editor after enabling pg_cron extension
-- Dashboard → Database → Extensions → pg_cron

-- Generate checks every day at 05:00 UK time (adjust for your host timezone)
-- select cron.schedule(
--   'generate-daily-checks',
--   '0 5 * * *',
--   $$ select public.generate_check_instances((timezone('Europe/London', now()))::date); $$
-- );

-- Or call your deployed app cron route via pg_net if preferred.
