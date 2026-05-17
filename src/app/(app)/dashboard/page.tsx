import { StatsCards } from "@/components/dashboard/stats-cards";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/layout/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { requireProfile, roleLabel } from "@/lib/auth";
import { summariseChecks, statusColour } from "@/lib/compliance";
import { createClient } from "@/lib/supabase/server";
import type { CheckInstance, Concern, UrgentNotice } from "@/lib/database.types";
import { formatDate } from "@/lib/utils";
import Link from "next/link";
import { startOfWeek, endOfWeek, format } from "date-fns";
import { AlertTriangle, ArrowRight, Building2, Map, Megaphone } from "lucide-react";

export default async function DashboardPage() {
  const profile = await requireProfile();
  const supabase = await createClient();

  const weekStart = format(startOfWeek(new Date(), { weekStartsOn: 1 }), "yyyy-MM-dd");
  const weekEnd = format(endOfWeek(new Date(), { weekStartsOn: 1 }), "yyyy-MM-dd");

  let checkQuery = supabase
    .from("check_instances")
    .select("*, check_templates(*), centres(*, regions(*))")
    .gte("due_date", weekStart)
    .lte("due_date", weekEnd);

  if (profile.role === "site_manager" && profile.centre_id) {
    checkQuery = checkQuery.eq("centre_id", profile.centre_id);
  } else if (profile.role === "region_manager" && profile.region_id) {
    const { data: centres } = await supabase
      .from("centres")
      .select("id")
      .eq("region_id", profile.region_id);
    const ids = centres?.map((c) => c.id) ?? [];
    if (ids.length) checkQuery = checkQuery.in("centre_id", ids);
  }

  let noticeQuery = supabase
    .from("urgent_notices")
    .select("*, centres(name, code)")
    .neq("status", "closed")
    .order("created_at", { ascending: false })
    .limit(5);

  let concernQuery = supabase
    .from("concerns")
    .select("*, centres(name)")
    .eq("status", "open")
    .order("created_at", { ascending: false })
    .limit(5);

  if (profile.role === "site_manager" && profile.centre_id) {
    noticeQuery = noticeQuery.eq("centre_id", profile.centre_id);
    concernQuery = concernQuery.eq("centre_id", profile.centre_id);
  } else if (profile.role === "region_manager" && profile.region_id) {
    const { data: centres } = await supabase
      .from("centres")
      .select("id")
      .eq("region_id", profile.region_id);
    const ids = centres?.map((c) => c.id) ?? [];
    if (ids.length) {
      noticeQuery = noticeQuery.in("centre_id", ids);
      concernQuery = concernQuery.in("centre_id", ids);
    }
  }

  const [{ data: checks }, { data: openConcerns }, { data: urgentNotices }] = await Promise.all([
    checkQuery,
    concernQuery,
    noticeQuery,
  ]);

  const summary = summariseChecks((checks ?? []) as CheckInstance[]);

  const scopeLabel =
    profile.role === "uk_admin"
      ? "UK-wide overview"
      : profile.role === "trustee"
        ? "UK governance view (read-only)"
        : profile.role === "region_manager"
          ? "Regional overview"
          : "Your centre";

  const showDrillDown = profile.role !== "site_manager";

  return (
    <div className="space-y-8">
      <PageHeader
        title="Dashboard"
        description={`${scopeLabel} · ${roleLabel(profile.role)} · week of ${formatDate(weekStart)}`}
      />

      {(urgentNotices ?? []).length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-red-700">
              <Megaphone className="h-5 w-5" />
              Urgent notices
            </h2>
            <Link href="/notices" className="text-sm font-medium text-brand-600 hover:text-brand-700">
              View all
            </Link>
          </div>
          <ul className="space-y-2">
            {(urgentNotices as UrgentNotice[]).map((n) => (
              <li key={n.id}>
                <Card className="border-l-4 border-l-red-500 bg-red-50/30 p-4">
                  <CardTitle className="text-base">{n.title}</CardTitle>
                  <CardDescription>
                    {(n.centres as { name?: string })?.name ?? "Centre"} · {n.status.replace("_", " ")}
                  </CardDescription>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      )}

      <StatsCards summary={summary} />

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Open concerns</h2>
          <Link
            href="/concerns"
            className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700"
          >
            View all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {(openConcerns ?? []).length === 0 ? (
          <EmptyState
            icon={AlertTriangle}
            title="No open concerns"
            description="Concerns raised by centres will appear here."
          />
        ) : (
          <ul className="space-y-3">
            {(openConcerns as Concern[]).map((c) => (
              <li key={c.id}>
                <Card hover className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <CardTitle>{c.title}</CardTitle>
                    <CardDescription>
                      {(c.centres as { name?: string })?.name ?? "Centre"} ·{" "}
                      {formatDate(c.created_at)}
                    </CardDescription>
                  </div>
                  <Badge className={statusColour(c.priority)}>{c.priority}</Badge>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      {showDrillDown && (
        <section className="grid gap-4 sm:grid-cols-2">
          <Link href="/regions" className="group block">
            <Card hover className="h-full">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600">
                  <Map className="h-6 w-6" />
                </div>
                <div>
                  <CardTitle>Regions</CardTitle>
                  <CardDescription>
                    Compliance rollup by UK region — drill into centres.
                  </CardDescription>
                  <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand-600 group-hover:gap-2 transition-all">
                    Explore regions <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </Card>
          </Link>
          <Link href="/centres" className="group block">
            <Card hover className="h-full">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-500/10 text-violet-600">
                  <Building2 className="h-6 w-6" />
                </div>
                <div>
                  <CardTitle>Centres</CardTitle>
                  <CardDescription>Browse sites and per-centre check completion.</CardDescription>
                  <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand-600 group-hover:gap-2 transition-all">
                    Browse centres <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </Card>
          </Link>
          {(profile.role === "uk_admin" || profile.role === "trustee") && (
            <Link href="/reports" className="group block sm:col-span-2">
              <Card hover className="h-full border-brand-200/60 bg-brand-50/20">
                <CardTitle>Reports &amp; governance</CardTitle>
                <CardDescription>
                  Export CSV, view regional statistics, and board-level compliance summary.
                </CardDescription>
              </Card>
            </Link>
          )}
        </section>
      )}

      {profile.role === "site_manager" && (
        <section className="grid gap-4 sm:grid-cols-2">
          <Link href="/checks" className="block">
            <Card hover>
              <CardTitle>Complete checks</CardTitle>
              <CardDescription>Daily and weekly checks for your centre.</CardDescription>
            </Card>
          </Link>
          <Link href="/concerns/new" className="block">
            <Card hover>
              <CardTitle>Raise a concern</CardTitle>
              <CardDescription>Log an H&amp;S issue for UK and regional review.</CardDescription>
            </Card>
          </Link>
        </section>
      )}
    </div>
  );
}
