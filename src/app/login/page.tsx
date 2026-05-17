"use client";

import { createClient, getSupabaseConfigError, withTimeout } from "@/lib/supabase/client";
import { friendlyAuthError } from "@/lib/auth-errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Shield, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

const highlights = [
  "Daily & weekly checks across all centres",
  "Raise and track H&S concerns",
  "UK → region → site visibility",
];

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [configError, setConfigError] = useState<string | null>(null);

  useEffect(() => {
    setConfigError(getSupabaseConfigError());
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const envErr = getSupabaseConfigError();
    if (envErr) {
      setError(envErr);
      setLoading(false);
      return;
    }

    try {
      const supabase = createClient();
      const normalizedEmail = email.trim().toLowerCase();

      const { error: authError } = await withTimeout(
        supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        }),
      );

      if (authError) {
        setError(friendlyAuthError(authError.message));
        setLoading(false);
        return;
      }

      const {
        data: { session },
      } = await withTimeout(supabase.auth.getSession(), 10000);

      if (!session) {
        setError(
          "Signed in but session was not saved. Allow cookies for this site, or check Supabase Auth URL settings include your Vercel domain.",
        );
        setLoading(false);
        return;
      }

      window.location.assign("/dashboard");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Sign-in failed";
      setError(friendlyAuthError(message));
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen">
      <div className="relative hidden w-1/2 overflow-hidden bg-gradient-to-br from-slate-900 via-slate-900 to-brand-900 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-brand-500/20 via-transparent to-transparent" />
        <Link href="/" className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-600 shadow-lg">
            <Shield className="h-6 w-6 text-white" />
          </div>
          <span className="text-lg font-bold text-white">HS Compliance Hub</span>
        </Link>
        <div className="relative">
          <h2 className="text-3xl font-bold leading-tight text-white">
            Health &amp; safety compliance, built for UK multi-site operations.
          </h2>
          <ul className="mt-8 space-y-4">
            {highlights.map((item) => (
              <li key={item} className="flex items-center gap-3 text-slate-300">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-brand-400" />
                {item}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-slate-500">© HS Compliance Hub</p>
      </div>

      <div className="flex w-full flex-col justify-center px-6 py-12 lg:w-1/2 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-600">
              <Shield className="h-6 w-6 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">Sign in</h1>
            <p className="text-slate-500">HS Compliance Hub</p>
          </div>

          <div className="mb-8 hidden lg:block">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Welcome back</h1>
            <p className="mt-1 text-slate-500">Sign in to your compliance dashboard</p>
          </div>

          {configError && (
            <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              {configError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xl shadow-slate-200/40 sm:p-8">
            <Input
              label="Email"
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              placeholder="you@organisation.com"
              disabled={loading || Boolean(configError)}
            />
            <Input
              label="Password"
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              disabled={loading || Boolean(configError)}
            />
            {error && (
              <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
            )}
            <Button
              type="submit"
              disabled={loading || Boolean(configError)}
              className="w-full"
              size="lg"
            >
              {loading ? "Signing in…" : "Sign in"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-400">
            <Link href="/" className="font-medium text-slate-600 hover:text-brand-600">
              ← Back to home
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
