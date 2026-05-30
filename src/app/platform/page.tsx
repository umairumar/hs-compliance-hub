import { PageHeader } from "@/components/layout/page-header";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { createAdminClient } from "@/lib/supabase/admin";
import { PLANS } from "@/lib/saas/plans";
import { formatDate } from "@/lib/utils";
import Link from "next/link";

export default async function PlatformDashboardPage() {
  const admin = createAdminClient();

  const [{ data: orgs }, { data: events }] = await Promise.all([
    admin.from("organizations").select("*").order("created_at", { ascending: false }),
    admin
      .from("saas_events")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  const active = (orgs ?? []).filter((o) => o.subscription_status === "active" || o.subscription_status === "trialing");
  const mrr = active.reduce((sum, o) => {
    const plan = PLANS.find((p) => p.code === o.plan_code);
    return sum + (plan?.priceMonthlyGbp ?? 0);
  }, 0);

  const byPlan = PLANS.map((p) => ({
    ...p,
    count: (orgs ?? []).filter((o) => o.plan_code === p.code && active.some((a) => a.id === o.id)).length,
  }));

  return (
    <div className="space-y-8">
      <PageHeader
        title="SaaS overview"
        description="Monitor subscriptions, revenue, and customer activity."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardTitle className="text-sm text-slate-500">Est. MRR</CardTitle>
          <CardDescription className="mt-2 text-3xl font-bold text-slate-900">
            £{mrr.toLocaleString()}
          </CardDescription>
        </Card>
        <Card>
          <CardTitle className="text-sm text-slate-500">Active customers</CardTitle>
          <CardDescription className="mt-2 text-3xl font-bold text-slate-900">
            {active.length}
          </CardDescription>
        </Card>
        <Card>
          <CardTitle className="text-sm text-slate-500">Total organisations</CardTitle>
          <CardDescription className="mt-2 text-3xl font-bold text-slate-900">
            {orgs?.length ?? 0}
          </CardDescription>
        </Card>
        <Card>
          <CardTitle className="text-sm text-slate-500">Past due</CardTitle>
          <CardDescription className="mt-2 text-3xl font-bold text-red-600">
            {(orgs ?? []).filter((o) => o.subscription_status === "past_due").length}
          </CardDescription>
        </Card>
      </div>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <CardTitle>Customers by plan</CardTitle>
          <ul className="mt-4 space-y-2">
            {byPlan.map((p) => (
              <li key={p.code} className="flex justify-between text-sm">
                <span>{p.name}</span>
                <span className="font-medium">{p.count}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="p-5">
          <CardTitle>Recent activity</CardTitle>
          <ul className="mt-4 space-y-2 text-sm text-slate-600">
            {(events ?? []).length === 0 ? (
              <li>No events yet</li>
            ) : (
              (events ?? []).map((e) => (
                <li key={e.id}>
                  {e.event_type} · {formatDate(e.created_at)}
                </li>
              ))
            )}
          </ul>
        </Card>
      </section>

      <div className="flex flex-wrap gap-3">
        <Link href="/platform/organizations" className="text-sm font-medium text-brand-600">
          Manage customers →
        </Link>
        <Link href="/platform/coupons" className="text-sm font-medium text-brand-600">
          Create coupon →
        </Link>
        <Link href="/platform/marketing" className="text-sm font-medium text-brand-600">
          Email campaigns →
        </Link>
      </div>
    </div>
  );
}
