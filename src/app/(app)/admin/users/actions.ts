"use server";

import { requireRole } from "@/lib/auth";
import { createAdminClient, hasAdminClient } from "@/lib/supabase/admin";
import type { UserRole } from "@/lib/database.types";
import { revalidatePath } from "next/cache";

function assertAdmin() {
  if (!hasAdminClient()) {
    return "User management requires SUPABASE_SERVICE_ROLE_KEY in environment variables.";
  }
  return null;
}

export async function listUsersForAdmin() {
  await requireRole("uk_admin");
  const configError = assertAdmin();
  if (configError) return { ok: false as const, error: configError, users: [] };

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("profiles")
    .select("id, full_name, email, role, region_id, centre_id, is_active, created_at")
    .order("full_name");

  if (error) return { ok: false as const, error: error.message, users: [] };
  return { ok: true as const, users: data ?? [] };
}

export async function createUserWithProfile(formData: FormData) {
  await requireRole("uk_admin");
  const configError = assertAdmin();
  if (configError) return { ok: false, error: configError };

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const fullName = String(formData.get("full_name") ?? "").trim();
  const role = String(formData.get("role") ?? "") as UserRole;
  const regionId = String(formData.get("region_id") ?? "").trim() || null;
  const centreId = String(formData.get("centre_id") ?? "").trim() || null;

  if (!email || !password || !fullName) {
    return { ok: false, error: "Email, password, and full name are required." };
  }
  if (password.length < 8) {
    return { ok: false, error: "Password must be at least 8 characters." };
  }

  const scopeError = validateRoleScope(role, regionId, centreId);
  if (scopeError) return { ok: false, error: scopeError };

  const admin = createAdminClient();
  const { data: authData, error: authError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });

  if (authError || !authData.user) {
    return { ok: false, error: authError?.message ?? "Failed to create auth user." };
  }

  const { error: profileError } = await admin.from("profiles").insert({
    id: authData.user.id,
    email,
    full_name: fullName,
    role,
    region_id: regionId,
    centre_id: centreId,
    is_active: true,
  });

  if (profileError) {
    await admin.auth.admin.deleteUser(authData.user.id);
    return { ok: false, error: profileError.message };
  }

  revalidatePath("/admin/users");
  return { ok: true };
}

export async function updateUserProfile(formData: FormData) {
  await requireRole("uk_admin");
  const configError = assertAdmin();
  if (configError) return { ok: false, error: configError };

  const userId = String(formData.get("user_id") ?? "");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const fullName = String(formData.get("full_name") ?? "").trim();
  const role = String(formData.get("role") ?? "") as UserRole;
  const regionId = String(formData.get("region_id") ?? "").trim() || null;
  const centreId = String(formData.get("centre_id") ?? "").trim() || null;
  const isActive = formData.get("is_active") === "on";

  if (!userId || !email || !fullName) {
    return { ok: false, error: "User id, email, and full name are required." };
  }

  const scopeError = validateRoleScope(role, regionId, centreId);
  if (scopeError) return { ok: false, error: scopeError };

  const admin = createAdminClient();

  const { error: authError } = await admin.auth.admin.updateUserById(userId, { email });
  if (authError) return { ok: false, error: authError.message };

  const { error: profileError } = await admin
    .from("profiles")
    .update({
      email,
      full_name: fullName,
      role,
      region_id: regionId,
      centre_id: centreId,
      is_active: isActive,
      updated_at: new Date().toISOString(),
    })
    .eq("id", userId);

  if (profileError) return { ok: false, error: profileError.message };

  revalidatePath("/admin/users");
  return { ok: true };
}

export async function resetUserPassword(userId: string, newPassword: string) {
  await requireRole("uk_admin");
  const configError = assertAdmin();
  if (configError) return { ok: false, error: configError };

  if (!newPassword || newPassword.length < 8) {
    return { ok: false, error: "Password must be at least 8 characters." };
  }

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.updateUserById(userId, { password: newPassword });
  if (error) return { ok: false, error: error.message };

  return { ok: true };
}

export async function deleteUser(userId: string) {
  await requireRole("uk_admin");
  const configError = assertAdmin();
  if (configError) return { ok: false, error: configError };

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin/users");
  return { ok: true };
}

function validateRoleScope(
  role: UserRole,
  regionId: string | null,
  centreId: string | null,
): string | null {
  if (role === "uk_admin" || role === "trustee") {
    if (regionId || centreId) return "UK admin and trustee users must not have a region or centre.";
  }
  if (role === "region_manager") {
    if (!regionId || centreId) return "Regional managers need a region and no centre.";
  }
  if (role === "site_manager") {
    if (!centreId) return "Site managers need a centre.";
  }
  return null;
}
