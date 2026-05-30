"use client";

import { createCoupon } from "@/app/platform/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function CouponForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await createCoupon(new FormData(e.currentTarget));
    setLoading(false);
    if (!res.ok) {
      setError(res.error ?? "Failed");
      return;
    }
    (e.target as HTMLFormElement).reset();
    router.refresh();
  }

  return (
    <Card className="p-6">
      <h2 className="font-semibold text-slate-900">Create coupon</h2>
      <form onSubmit={onSubmit} className="mt-4 grid gap-4 sm:grid-cols-2">
        <Input label="Code" name="code" required placeholder="LAUNCH20" />
        <Input label="Description" name="description" placeholder="Launch discount" />
        <Input label="Percent off" name="percent_off" type="number" min={1} max={100} placeholder="20" />
        <Input label="OR amount off (£)" name="amount_off_gbp" type="number" min={1} placeholder="10" />
        <Input label="Max redemptions" name="max_redemptions" type="number" min={1} />
        <Input label="Valid until" name="valid_until" type="date" />
        {error && <p className="text-sm text-red-600 sm:col-span-2">{error}</p>}
        <Button type="submit" disabled={loading} className="sm:col-span-2">
          {loading ? "Creating…" : "Create coupon"}
        </Button>
      </form>
    </Card>
  );
}
