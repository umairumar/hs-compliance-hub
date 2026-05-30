import { CouponForm } from "@/components/platform/coupon-form";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Coupon } from "@/lib/database.types";

export default async function PlatformCouponsPage() {
  const admin = createAdminClient();
  const { data: coupons } = await admin.from("coupons").select("*").order("created_at", { ascending: false });

  return (
    <div className="space-y-8">
      <PageHeader
        title="Coupons"
        description="Discount codes for new signups (applied manually on invoices)."
      />
      <CouponForm />
      <ul className="space-y-3">
        {(coupons as Coupon[] | null)?.map((c) => (
          <li key={c.id}>
            <Card className="flex flex-wrap items-center justify-between gap-4 p-4">
              <div>
                <p className="font-mono font-bold text-slate-900">{c.code}</p>
                {c.description && <p className="text-sm text-slate-500">{c.description}</p>}
              </div>
              <div className="flex items-center gap-3 text-sm">
                {c.percent_off && <span>{c.percent_off}% off</span>}
                {c.amount_off_gbp && <span>£{c.amount_off_gbp} off</span>}
                <span>
                  Used {c.redemption_count}
                  {c.max_redemptions ? ` / ${c.max_redemptions}` : ""}
                </span>
                <Badge>{c.is_active ? "Active" : "Inactive"}</Badge>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
