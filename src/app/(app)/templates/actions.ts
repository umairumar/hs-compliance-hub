"use server";

import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { CheckFrequency } from "@/lib/database.types";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function saveCheckTemplate(formData: FormData) {
  await requireRole("uk_admin");

  const id = String(formData.get("id") ?? "").trim() || null;
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim() || null;
  const frequency = String(formData.get("frequency") ?? "") as CheckFrequency;
  const ukStandardRef = String(formData.get("uk_standard_ref") ?? "").trim() || null;
  const sortOrder = Number(formData.get("sort_order") ?? 0);
  const isActive = formData.get("is_active") === "on";

  if (!title) throw new Error("Title is required.");
  if (!["daily", "weekly", "monthly"].includes(frequency)) {
    throw new Error("Invalid frequency.");
  }

  const supabase = await createClient();
  const payload = {
    title,
    description,
    frequency,
    uk_standard_ref: ukStandardRef,
    sort_order: sortOrder,
    is_active: isActive,
  };

  if (id) {
    const { error } = await supabase.from("check_templates").update(payload).eq("id", id);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase.from("check_templates").insert(payload);
    if (error) throw new Error(error.message);
  }

  revalidatePath("/templates");
  redirect("/templates");
}

export async function deleteCheckTemplate(templateId: string) {
  await requireRole("uk_admin");
  const supabase = await createClient();

  const { error } = await supabase
    .from("check_templates")
    .update({ is_active: false })
    .eq("id", templateId);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/templates");
  return { ok: true };
}
