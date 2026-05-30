"use server";

import { requirePlatformAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import type { SubscriptionStatus } from "@/lib/database.types";
import { revalidatePath } from "next/cache";

export async function createCoupon(formData: FormData) {
  await requirePlatformAdmin();

  const code = String(formData.get("code") ?? "").trim().toUpperCase();
  const description = String(formData.get("description") ?? "").trim() || null;
  const percentOff = Number(formData.get("percent_off") || 0) || null;
  const amountOff = Number(formData.get("amount_off_gbp") || 0) || null;
  const maxRedemptions = Number(formData.get("max_redemptions") || 0) || null;
  const validUntil = String(formData.get("valid_until") ?? "").trim() || null;

  if (!code) return { ok: false, error: "Code is required." };
  if (!percentOff && !amountOff) return { ok: false, error: "Set percent or amount off." };

  const admin = createAdminClient();
  const { error } = await admin.from("coupons").insert({
    code,
    description,
    percent_off: percentOff,
    amount_off_gbp: amountOff,
    max_redemptions: maxRedemptions,
    valid_until: validUntil,
    is_active: true,
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath("/platform/coupons");
  return { ok: true };
}

export async function updateOrganizationStatus(organizationId: string, status: SubscriptionStatus) {
  await requirePlatformAdmin();
  const admin = createAdminClient();

  const { error } = await admin
    .from("organizations")
    .update({ subscription_status: status, updated_at: new Date().toISOString() })
    .eq("id", organizationId);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/platform/organizations");
  return { ok: true };
}

export async function createEmailCampaign(formData: FormData) {
  const profile = await requirePlatformAdmin();

  const subject = String(formData.get("subject") ?? "").trim();
  const bodyHtml = String(formData.get("body_html") ?? "").trim();
  const audience = String(formData.get("audience") ?? "all_customers");

  if (!subject || !bodyHtml) {
    return { ok: false, error: "Subject and body are required." };
  }

  const admin = createAdminClient();
  const { error } = await admin.from("email_campaigns").insert({
    subject,
    body_html: bodyHtml,
    body_text: bodyHtml.replace(/<[^>]+>/g, ""),
    audience,
    status: "draft",
    created_by: profile.id,
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath("/platform/marketing");
  return { ok: true };
}

export async function sendEmailCampaign(campaignId: string) {
  await requirePlatformAdmin();
  const admin = createAdminClient();

  const { data: campaign } = await admin
    .from("email_campaigns")
    .select("*")
    .eq("id", campaignId)
    .maybeSingle();

  if (!campaign || campaign.status === "sent") {
    return { ok: false, error: "Campaign not found or already sent." };
  }

  const { data: orgs } = await admin
    .from("organizations")
    .select("billing_email")
    .in("subscription_status", ["active", "trialing"])
    .not("billing_email", "is", null);

  const emails = [...new Set((orgs ?? []).map((o) => o.billing_email).filter(Boolean))] as string[];
  let sent = 0;

  if (process.env.RESEND_API_KEY) {
    for (const to of emails) {
      try {
        await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: process.env.RESEND_FROM_EMAIL ?? "HS Compliance Hub <onboarding@resend.dev>",
            to,
            subject: campaign.subject,
            html: campaign.body_html,
          }),
        });
        sent++;
      } catch {
        /* continue */
      }
    }
  } else {
    sent = emails.length;
  }

  await admin
    .from("email_campaigns")
    .update({
      status: "sent",
      sent_at: new Date().toISOString(),
      recipient_count: sent,
    })
    .eq("id", campaignId);

  revalidatePath("/platform/marketing");
  return {
    ok: true as const,
    message: process.env.RESEND_API_KEY
      ? `Sent to ${sent} recipients.`
      : `Marked sent (${emails.length} recipients). Set RESEND_API_KEY to deliver emails.`,
  };
}
