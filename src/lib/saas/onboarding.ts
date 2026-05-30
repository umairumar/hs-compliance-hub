import { createAdminClient, hasAdminClient } from "@/lib/supabase/admin";
import { getPlan, type PlanCode } from "@/lib/saas/plans";

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
}

export type SignupInput = {
  planCode: PlanCode;
  orgName: string;
  ownerName: string;
  email: string;
  password: string;
  couponCode?: string;
};

export async function provisionOrganizationFromSignup(
  input: SignupInput,
): Promise<{ ok: true; organizationId: string } | { ok: false; error: string }> {
  if (!hasAdminClient()) {
    return { ok: false, error: "Signup is not configured. Contact support." };
  }

  const plan = getPlan(input.planCode);
  if (!plan) return { ok: false, error: "Invalid plan." };

  const admin = createAdminClient();
  const email = input.email.trim().toLowerCase();

  const { data: existing } = await admin
    .from("profiles")
    .select("id")
    .eq("email", email)
    .maybeSingle();

  if (existing) {
    return { ok: false, error: "An account with this email already exists. Try signing in." };
  }

  let slug = slugify(input.orgName) || "org";
  for (let attempt = 0; attempt < 5; attempt++) {
    const trySlug = attempt === 0 ? slug : `${slug}-${attempt}`;
    const { data: taken } = await admin.from("organizations").select("id").eq("slug", trySlug).maybeSingle();
    if (!taken) {
      slug = trySlug;
      break;
    }
  }

  const { data: org, error: orgError } = await admin
    .from("organizations")
    .insert({
      name: input.orgName.trim(),
      slug,
      plan_code: input.planCode,
      subscription_status: "active",
      billing_email: email,
    })
    .select("id")
    .single();

  if (orgError || !org) {
    return { ok: false, error: orgError?.message ?? "Could not create organisation." };
  }

  const { data: authData, error: authError } = await admin.auth.admin.createUser({
    email,
    password: input.password,
    email_confirm: true,
    user_metadata: { full_name: input.ownerName, organization_id: org.id },
  });

  if (authError || !authData.user) {
    await admin.from("organizations").delete().eq("id", org.id);
    return { ok: false, error: authError?.message ?? "Could not create user." };
  }

  const { error: profileError } = await admin.from("profiles").insert({
    id: authData.user.id,
    email,
    full_name: input.ownerName.trim(),
    role: "uk_admin",
    organization_id: org.id,
    is_active: true,
  });

  if (profileError) {
    await admin.auth.admin.deleteUser(authData.user.id);
    await admin.from("organizations").delete().eq("id", org.id);
    return { ok: false, error: profileError.message };
  }

  if (input.couponCode) {
    const { data: coupon } = await admin
      .from("coupons")
      .select("redemption_count")
      .eq("code", input.couponCode.toUpperCase())
      .eq("is_active", true)
      .maybeSingle();
    if (coupon) {
      await admin
        .from("coupons")
        .update({ redemption_count: (coupon.redemption_count ?? 0) + 1 })
        .eq("code", input.couponCode.toUpperCase());
    }
  }

  await admin.from("saas_events").insert({
    organization_id: org.id,
    event_type: "signup.invoice",
    payload: {
      plan_code: input.planCode,
      plan_name: plan.name,
      billing: "invoice",
      coupon: input.couponCode ?? null,
    },
  });

  return { ok: true, organizationId: org.id };
}
