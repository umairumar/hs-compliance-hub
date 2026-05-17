import { getAuthUser, getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Shield } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignOutButton } from "./sign-out-button";

export default async function SetupPage() {
  const user = await getAuthUser();
  if (!user) redirect("/login");

  const profile = await getCurrentProfile();
  if (profile) redirect("/dashboard");

  const supabase = await createClient();
  const { data: profileCheck, error: profileError } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <Card className="w-full max-w-lg border-amber-200/80 shadow-xl shadow-amber-100/50">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100">
            <Shield className="h-6 w-6 text-amber-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Account not linked</h1>
            <p className="text-sm text-slate-500">Signed in, but your profile is missing or unreadable.</p>
          </div>
        </div>

        <div className="space-y-4 text-sm text-slate-700">
          <p>
            Add a row in <code className="rounded-md bg-slate-100 px-1.5 py-0.5 text-xs">profiles</code>{" "}
            that matches your login in Supabase.
          </p>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs">
            <p className="mb-2 font-sans text-xs font-semibold text-slate-900">Your user ID</p>
            <p className="break-all text-brand-700">{user.id}</p>
            <p className="mb-2 mt-3 font-sans text-xs font-semibold text-slate-900">Email</p>
            <p>{user.email}</p>
          </div>

          {profileError && (
            <div className="rounded-xl bg-red-50 px-4 py-3 text-red-700">
              {profileError.message}
              {profileError.message.includes("infinite recursion") && (
                <p className="mt-2 font-sans text-xs">
                  Run the RLS fix migration in <code>supabase/migrations/20260516120000_fix_profiles_rls_recursion.sql</code>
                </p>
              )}
            </div>
          )}

          {profileCheck === null && !profileError && (
            <p className="rounded-xl bg-amber-50 px-4 py-3 text-amber-800">
              No profile found. Run the SQL below in Supabase → SQL Editor.
            </p>
          )}

          <pre className="overflow-x-auto rounded-xl bg-slate-900 p-4 text-xs leading-relaxed text-slate-100">
{`insert into profiles (id, full_name, email, role, region_id, centre_id)
values (
  '${user.id}',
  'Your Name',
  '${user.email ?? "you@example.com"}',
  'uk_admin',
  null,
  null
);`}
          </pre>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/dashboard">
            <Button>Try dashboard</Button>
          </Link>
          <SignOutButton />
        </div>
      </Card>
    </main>
  );
}
