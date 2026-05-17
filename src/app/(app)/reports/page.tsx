import { DownloadReportButton } from "@/components/reports/download-report-button";
import { DownloadPdfButton } from "@/components/reports/download-pdf-button";
import { PageHeader } from "@/components/layout/page-header";
import { StatsCards } from "@/components/dashboard/stats-cards";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { canViewReports, requireProfile } from "@/lib/auth";
import { summariseChecks } from "@/lib/compliance";
import { createClient } from "@/lib/supabase/server";
import type { CheckInstance, Region } from "@/lib/database.types";
import { redirect } from "next/navigation";
import Link from "next/link";
import { endOfWeek, format, startOfWeek } from "date-fns";
import { ArrowRight } from "lucide-react";

export default async function ReportsPage() {
  const profile = await requireProfile();
  if (!canViewReports(profile.role)) redirect("/dashboard");

  const supabase = await createClient();
  const weekStart = format(startOfWeek(new Date(), { weekStartsOn: 1 }), "yyyy-MM-dd");
  const weekEnd = format(endOfWeek(new Date(), { weekStartsOn: 1 }), "yyyy-MM-dd");

  const [{ data: regions }, { data: checks }, { data: openConcerns }, { data: openNotices }] =
    await Promise.all([
      supabase.from("regions").select("*").order("name"),
      supabase
        .from("check_instances")
        .select("*, centres(region_id)")
        .gte("due_date", weekStart)
        .lte("due_date", weekEnd),
      supabase.from("concerns").select("id").in("status", ["open", "in_review"]),
      supabase.from("urgent_notices").select("id").neq("status", "closed"),
    ]);

  const ukSummary = summariseChecks((checks ?? []) as CheckInstance[]);

  const regionStats = (regions as Region[] | null)?.map((region) => {
    const regionChecks = (checks ?? []).filter(
      (c) => (c.centres as { region_id?: string })?.region_id === region.id,
    ) as CheckInstance[];
    return { region, summary: summariseChecks(regionChecks) };
  });

  return (
    <div className="space-y-8">
      <PageHeader
        title="Reports & governance"
        description={
          profile.role === "trustee"
            ? "Read-only UK overview for trustees and board — drill into regions and centres."
            : "UK-wide statistics and exportable compliance reports."
        }
        action={
          <div className="flex flex-wrap gap-2">
            <DownloadReportButton />
            <DownloadPdfButton />
          </div>
        }
      />

      <StatsCards summary={ukSummary} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardTitle>Open concerns</CardTitle>
          <CardDescription className="mt-2 text-2xl font-bold text-slate-900">
            {openConcerns?.length ?? 0}
          </CardDescription>
        </Card>
        <Card>
          <CardTitle>Open urgent notices</CardTitle>
          <CardDescription className="mt-2 text-2xl font-bold text-red-600">
            {openNotices?.length ?? 0}
          </CardDescription>
        </Card>
      </div>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">By region (this week)</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {regionStats?.map(({ region, summary }) => (
            <Link key={region.id} href={`/centres?region=${region.id}`} className="group block">
              <Card hover className="h-full">
                <CardTitle>{region.name}</CardTitle>
                <CardDescription>
                  {summary.completionRate}% checks complete · {summary.overdue} overdue
                </CardDescription>
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand-600">
                  Drill into centres <ArrowRight className="h-4 w-4" />
                </span>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
