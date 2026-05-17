import { NextResponse } from "next/server";

/** Safe deployment check — open /api/health on Vercel (no secrets returned). */
export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  let supabaseHost: string | null = null;
  if (url) {
    try {
      supabaseHost = new URL(url).hostname;
    } catch {
      supabaseHost = null;
    }
  }

  const configured = Boolean(
    url &&
      key &&
      !url.includes("your-project") &&
      !key.includes("your-anon") &&
      url.startsWith("https://") &&
      url.includes(".supabase.co"),
  );

  return NextResponse.json({
    ok: configured,
    supabaseConfigured: configured,
    supabaseHost,
    hint: configured
      ? "Env vars are present on the server. If login still fails, set Supabase Auth Site URL + Redirect URLs to this Vercel domain and redeploy."
      : "Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in Vercel → Settings → Environment Variables (Production), then Redeploy.",
  });
}
