"use server";

import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function createTask(formData: FormData) {
  const profile = await requireProfile();
  if (profile.role !== "uk_admin") {
    return { ok: false, error: "Only UK administrators can create tasks." };
  }

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim() || null;
  const dueDate = String(formData.get("due_date") ?? "").trim() || null;
  const centreId = String(formData.get("centre_id") ?? "").trim() || null;
  const regionId = String(formData.get("region_id") ?? "").trim() || null;

  if (!title) return { ok: false, error: "Title is required." };
  if (!centreId && !regionId) {
    return { ok: false, error: "Assign to a centre or a region." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("tasks").insert({
    title,
    description,
    due_date: dueDate,
    centre_id: centreId,
    region_id: regionId,
    created_by: profile.id,
    status: "open",
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath("/tasks");
  return { ok: true };
}

export async function updateTaskStatus(taskId: string, status: string) {
  await requireProfile();
  const supabase = await createClient();

  const updates: Record<string, unknown> = { status };
  if (status === "completed") {
    updates.completed_at = new Date().toISOString();
  }

  const { error } = await supabase.from("tasks").update(updates).eq("id", taskId);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  return { ok: true };
}
