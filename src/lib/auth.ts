import { createClient } from "@/lib/supabase/server";
import type { Profile, UserRole } from "@/lib/database.types";
import { redirect } from "next/navigation";

export async function getAuthUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

export async function getCurrentProfile(): Promise<Profile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    console.error("Failed to load profile:", error.message);
    return null;
  }

  return data as Profile | null;
}

export async function requireProfile(): Promise<Profile> {
  const user = await getAuthUser();
  if (!user) redirect("/login");

  const profile = await getCurrentProfile();
  if (!profile) redirect("/setup");

  return profile;
}

export async function requireRole(...roles: UserRole[]): Promise<Profile> {
  const profile = await requireProfile();
  if (!roles.includes(profile.role)) redirect("/dashboard");
  return profile;
}

export async function requirePlatformAdmin(): Promise<Profile> {
  return requireRole("platform_admin");
}

export function roleLabel(role: UserRole): string {
  const labels: Record<UserRole, string> = {
    uk_admin: "UK Administrator",
    region_manager: "Regional Manager",
    site_manager: "Site Manager",
    trustee: "Trustee (read-only)",
    platform_admin: "Platform Administrator",
  };
  return labels[role];
}

export function isReadOnlyRole(role: UserRole): boolean {
  return role === "trustee";
}

export function isPlatformAdmin(role: UserRole): boolean {
  return role === "platform_admin";
}

export function canManageUsers(role: UserRole): boolean {
  return role === "uk_admin";
}

export function canManageTemplates(role: UserRole): boolean {
  return role === "uk_admin";
}

export function canCreateTasks(role: UserRole): boolean {
  return role === "uk_admin" || role === "region_manager";
}

export function canCreateNotices(role: UserRole): boolean {
  return role === "uk_admin" || role === "region_manager";
}

export function canViewReports(role: UserRole): boolean {
  return role === "uk_admin" || role === "trustee";
}

export function canAccessRegion(profile: Profile, regionId: string): boolean {
  if (profile.role === "uk_admin" || profile.role === "trustee") return true;
  if (profile.role === "region_manager") return profile.region_id === regionId;
  return false;
}
