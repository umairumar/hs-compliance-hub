import { CampaignCreateForm, CampaignList } from "@/components/platform/marketing-forms";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { createAdminClient } from "@/lib/supabase/admin";
import type { EmailCampaign } from "@/lib/database.types";

export default async function PlatformMarketingPage() {
  const admin = createAdminClient();
  const { data: campaigns } = await admin
    .from("email_campaigns")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-8">
      <PageHeader
        title="Email marketing"
        description="Draft and send updates to active customers. Set RESEND_API_KEY for delivery."
      />

      {!process.env.RESEND_API_KEY && (
        <Card className="border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Add RESEND_API_KEY and RESEND_FROM_EMAIL to send real emails. Without it, campaigns are
          logged only.
        </Card>
      )}

      <CampaignCreateForm />
      <CampaignList campaigns={(campaigns ?? []) as EmailCampaign[]} />
    </div>
  );
}
