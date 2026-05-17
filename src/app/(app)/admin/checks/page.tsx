import { GenerateChecksPanel } from "./generate-checks-panel";
import { PageHeader } from "@/components/layout/page-header";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function AdminChecksPage() {
  const profile = await requireProfile();
  if (profile.role !== "uk_admin") redirect("/dashboard");

  const supabase = await createClient();
  const [{ count: centreCount }, { count: templateCount }, { count: instanceCount }] =
    await Promise.all([
      supabase.from("centres").select("*", { count: "exact", head: true }).eq("is_active", true),
      supabase
        .from("check_templates")
        .select("*", { count: "exact", head: true })
        .eq("is_active", true),
      supabase.from("check_instances").select("*", { count: "exact", head: true }),
    ]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Schedule checks"
        description="Generate daily and weekly check instances for all centres. Run after importing centres or adding templates."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Active centres" value={centreCount ?? 0} />
        <Stat label="Active templates" value={templateCount ?? 0} />
        <Stat label="Check instances" value={instanceCount ?? 0} />
      </div>

      <GenerateChecksPanel />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
      <p className="mt-1 text-3xl font-bold text-slate-900">{value}</p>
    </div>
  );
}
