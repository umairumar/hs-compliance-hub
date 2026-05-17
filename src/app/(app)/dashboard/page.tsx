import { StatsCards } from "@/components/dashboard/stats-cards";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/layout/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { requireProfile, roleLabel } from "@/lib/auth";
import { summariseChecks, statusColour } from "@/lib/compliance";
import { createClient } from "@/lib/supabase/server";
import type { CheckInstance, Concern } from "@/lib/database.types";
import { formatDate } from "@/lib/utils";
import Link from "next/link";
import { startOfWeek, endOfWeek, format } from "date-fns";
import { AlertTriangle, ArrowRight, Building2, Map } from "lucide-react";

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

  const { data: checks } = await checkQuery;
  const summary = summariseChecks((checks ?? []) as CheckInstance[]);

  let concernQuery = supabase
    .from("concerns")
    .select("*, centres(name)")
    .eq("status", "open")
    .order("created_at", { ascending: false })
    .limit(5);

  if (profile.role === "site_manager" && profile.centre_id) {
    concernQuery = concernQuery.eq("centre_id", profile.centre_id);
  } else if (profile.role === "region_manager" && profile.region_id) {
    const { data: centres } = await supabase
      .from("centres")
      .select("id")
      .eq("region_id", profile.region_id);
    const ids = centres?.map((c) => c.id) ?? [];
    if (ids.length) concernQuery = concernQuery.in("centre_id", ids);
  }

  const { data: openConcerns } = await concernQuery;

  const scopeLabel =
    profile.role === "uk_admin"
      ? "UK-wide overview"
      : profile.role === "region_manager"
        ? "Regional overview"
        : "Your centre";

  return (
    <div className="space-y-8">
      <PageHeader
        title="Dashboard"
        description={`${scopeLabel} · ${roleLabel(profile.role)} · week of ${formatDate(weekStart)}`}
      />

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
            description="Your sites are in good standing. Concerns raised by centres will appear here."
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

      {profile.role !== "site_manager" && (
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
                    View compliance rollup by UK region and drill into centres.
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
                  <CardDescription>
                    Browse all active sites and per-centre check completion.
                  </CardDescription>
                  <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand-600 group-hover:gap-2 transition-all">
                    Browse centres <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </Card>
          </Link>
        </section>
      )}
    </div>
  );
}
