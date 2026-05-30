"use client";

import { submitSignupRequest } from "@/app/pricing/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { PlanCode } from "@/lib/saas/plans";
import { useActionState } from "react";

export function SignupForm({
  planCode,
  planName,
  priceGbp,
}: {
  planCode: PlanCode;
  planName: string;
  priceGbp: number;
}) {
  const boundAction = submitSignupRequest.bind(null);
  const [state, formAction, pending] = useActionState(boundAction, null);

  return (
    <Card className="max-w-lg border-slate-200 p-6 shadow-xl">
      <p className="text-sm font-medium text-brand-600">{planName} plan</p>
      <p className="mt-1 text-3xl font-bold text-slate-900">
        £{priceGbp}
        <span className="text-base font-normal text-slate-500">/month</span>
      </p>
      <p className="mt-2 text-sm text-slate-500">Billed by invoice · no card required today</p>

      <form action={formAction} className="mt-6 space-y-4">
        <input type="hidden" name="planCode" value={planCode} />
        <Input label="Organisation name" name="orgName" required placeholder="e.g. ABC Nurseries Ltd" />
        <Input label="Your full name" name="ownerName" required placeholder="Account owner" />
        <Input label="Work email" name="email" type="email" required placeholder="you@organisation.com" />
        <Input
          label="Password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
        />
        <Input label="Discount code (optional)" name="couponCode" placeholder="If we provided one" />
        {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
        <Button type="submit" className="w-full" size="lg" disabled={pending}>
          {pending ? "Creating your account…" : "Start with invoice billing"}
        </Button>
      </form>
    </Card>
  );
}
