import { createBrowserClient } from "@supabase/ssr";

export function getSupabaseConfigError(): string | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in Vercel → Settings → Environment Variables, then redeploy.";
  }
  if (url.includes("your-project") || key.includes("your-anon")) {
    return "Supabase still uses placeholder keys. Set real values in Vercel environment variables and redeploy.";
  }
  if (!url.startsWith("https://") || !url.includes(".supabase.co")) {
    return "NEXT_PUBLIC_SUPABASE_URL does not look like a valid Supabase project URL.";
  }
  return null;
}

export function createClient() {
  const configError = getSupabaseConfigError();
  if (configError) {
    throw new Error(configError);
  }

  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}

/** Avoid hanging forever if Supabase auth is unreachable (wrong URL, network, paused project). */
export function withTimeout<T>(promise: Promise<T>, ms = 20000): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(
        () =>
          reject(
            new Error(
              "Sign-in timed out. Check Supabase project is active, env vars on Vercel are correct, and you redeployed after adding them.",
            ),
          ),
        ms,
      ),
    ),
  ]);
}
