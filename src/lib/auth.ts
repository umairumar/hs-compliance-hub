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

export function roleLabel(role: UserRole): string {
  const labels: Record<UserRole, string> = {
    uk_admin: "UK Administrator",
    region_manager: "Regional Manager",
    site_manager: "Site Manager",
  };
  return labels[role];
}

export function canAccessRegion(profile: Profile, regionId: string): boolean {
  if (profile.role === "uk_admin") return true;
  if (profile.role === "region_manager") return profile.region_id === regionId;
  return false;
}
