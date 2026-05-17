"use server";

import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function updateConcernStatus(concernId: string, status: string) {
  const profile = await requireProfile();
  if (profile.role === "site_manager") {
    return { ok: false, error: "Site managers cannot change concern status." };
  }

  const supabase = await createClient();
  const updates: Record<string, unknown> = { status, updated_at: new Date().toISOString() };

  if (status === "resolved" || status === "closed") {
    updates.resolved_at = new Date().toISOString();
    updates.resolved_by = profile.id;
  }

  const { error } = await supabase.from("concerns").update(updates).eq("id", concernId);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/concerns");
  revalidatePath("/dashboard");
  return { ok: true };
}
