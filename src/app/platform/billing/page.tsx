import { PageHeader } from "@/components/layout/page-header";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { createAdminClient } from "@/lib/supabase/admin";
import { PLANS } from "@/lib/saas/plans";

export default async function PlatformBillingPage() {
  const admin = createAdminClient();
  const { data: orgs } = await admin
    .from("organizations")
    .select("plan_code, subscription_status, billing_email, name")
    .order("name");

  const rows = PLANS.map((plan) => {
    const customers = (orgs ?? []).filter((o) => o.plan_code === plan.code);
    const paying = customers.filter(
      (o) => o.subscription_status === "active" || o.subscription_status === "trialing",
    );
    return {
      plan: plan.name,
      price: plan.priceMonthlyGbp,
      customers: customers.length,
      paying: paying.length,
      revenue: paying.length * plan.priceMonthlyGbp,
    };
  });

  const totalMrr = rows.reduce((s, r) => s + r.revenue, 0);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Billing & invoicing"
        description="Monthly invoice model — track expected revenue and customer billing contacts."
      />

      <Card className="p-5">
        <CardTitle>Estimated monthly revenue</CardTitle>
        <CardDescription className="mt-2 text-3xl font-bold text-slate-900">
          £{totalMrr.toLocaleString()}
        </CardDescription>
        <p className="mt-2 text-sm text-slate-500">
          Based on active customers × plan price. Raise invoices outside the app (Xero, QuickBooks,
          etc.) using each customer&apos;s billing email below.
        </p>
      </Card>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-slate-50">
            <tr>
              <th className="px-4 py-3">Plan</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Customers</th>
              <th className="px-4 py-3">Active</th>
              <th className="px-4 py-3">Est. MRR</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.plan} className="border-b">
                <td className="px-4 py-3 font-medium">{r.plan}</td>
                <td className="px-4 py-3">£{r.price}/mo</td>
                <td className="px-4 py-3">{r.customers}</td>
                <td className="px-4 py-3">{r.paying}</td>
                <td className="px-4 py-3">£{r.revenue}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Card className="p-5">
        <CardTitle>Billing contacts</CardTitle>
        <ul className="mt-4 divide-y text-sm">
          {(orgs ?? []).map((o) => (
            <li key={o.name} className="flex justify-between py-2">
              <span className="font-medium">{o.name}</span>
              <span className="text-slate-500">
                {o.billing_email ?? "—"} · {o.plan_code} · {o.subscription_status}
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
