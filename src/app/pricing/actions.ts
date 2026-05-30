"use server";

import { provisionOrganizationFromSignup } from "@/lib/saas/onboarding";
import type { PlanCode } from "@/lib/saas/plans";
import { getPlan } from "@/lib/saas/plans";
import { redirect } from "next/navigation";

export async function submitSignupRequest(
  _prev: { error?: string } | null,
  formData: FormData,
): Promise<{ error?: string } | null> {
  const planCode = String(formData.get("planCode") ?? "") as PlanCode;
  const orgName = String(formData.get("orgName") ?? "").trim();
  const ownerName = String(formData.get("ownerName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const couponCode = String(formData.get("couponCode") ?? "").trim() || undefined;

  if (!getPlan(planCode)) {
    return { error: "Please select a valid plan." };
  }
  if (!orgName || !ownerName || !email) {
    return { error: "All fields are required." };
  }
  if (password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }

  const result = await provisionOrganizationFromSignup({
    planCode,
    orgName,
    ownerName,
    email,
    password,
    couponCode,
  });

  if (!result.ok) {
    return { error: result.error };
  }

  redirect("/onboarding/success");
}
