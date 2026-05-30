import { SignupForm } from "@/components/pricing/signup-form";
import { Button } from "@/components/ui/button";
import { PLANS, type PlanCode } from "@/lib/saas/plans";
import { cn } from "@/lib/utils";
import { Check, Shield } from "lucide-react";
import Link from "next/link";

export default async function PricingPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  const { plan: selectedPlan } = await searchParams;
  const activeCode = (PLANS.some((p) => p.code === selectedPlan) ? selectedPlan : "growth") as PlanCode;
  const active = PLANS.find((p) => p.code === activeCode)!;

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2 font-bold text-slate-900">
            <Shield className="h-6 w-6 text-brand-600" />
            HS Compliance Hub
          </Link>
          <Link href="/login">
            <Button variant="secondary" size="sm">
              Sign in
            </Button>
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">
            Simple pricing for UK multi-site H&amp;S
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-slate-600">
            Choose a plan and create your workspace. We invoice monthly by bank transfer — no online
            card payment required.
          </p>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {PLANS.map((plan) => (
            <Link
              key={plan.code}
              href={`/pricing?plan=${plan.code}`}
              className={cn(
                "rounded-2xl border bg-white p-6 shadow-sm transition-all hover:shadow-md",
                plan.code === activeCode
                  ? "border-brand-500 ring-2 ring-brand-500/30"
                  : "border-slate-200",
                plan.highlighted && plan.code !== activeCode && "border-brand-200",
              )}
            >
              {plan.highlighted && (
                <span className="mb-3 inline-block rounded-full bg-brand-100 px-3 py-0.5 text-xs font-semibold text-brand-800">
                  Most popular
                </span>
              )}
              <h2 className="text-xl font-bold text-slate-900">{plan.name}</h2>
              <p className="mt-1 text-sm text-slate-500">{plan.description}</p>
              <p className="mt-4 text-3xl font-bold text-slate-900">
                £{plan.priceMonthlyGbp}
                <span className="text-sm font-normal text-slate-500">/mo</span>
              </p>
              <ul className="mt-6 space-y-2">
                {plan.features.map((f) => (
                  <li key={f} className="flex gap-2 text-sm text-slate-600">
                    <Check className="h-4 w-4 shrink-0 text-brand-600" />
                    {f}
                  </li>
                ))}
              </ul>
            </Link>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center gap-8 lg:flex-row lg:items-start lg:justify-center">
          <SignupForm planCode={active.code} planName={active.name} priceGbp={active.priceMonthlyGbp} />
          <div className="max-w-md text-sm text-slate-500">
            <p className="font-medium text-slate-700">How invoicing works</p>
            <ol className="mt-3 list-decimal space-y-2 pl-5">
              <li>Create your account — you can use the app straight away.</li>
              <li>We send a monthly invoice to your billing email.</li>
              <li>Pay by bank transfer within the agreed terms (typically 14 days).</li>
              <li>Your plan limits (centres, users) match the tier you selected.</li>
            </ol>
            <p className="mt-4 text-slate-600">
              Questions or enterprise quotes?{" "}
              <a href="mailto:billing@hscompliancehub.com" className="text-brand-600 underline">
                billing@hscompliancehub.com
              </a>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
