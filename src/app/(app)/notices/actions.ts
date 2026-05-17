"use server";

import { canCreateNotices, requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { UrgentNoticeStatus } from "@/lib/database.types";
import { revalidatePath } from "next/cache";

export async function createUrgentNotice(formData: FormData) {
  const profile = await requireProfile();
  if (!canCreateNotices(profile.role)) {
    return { ok: false, error: "Only UK or regional management can issue urgent notices." };
  }

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const centreId = String(formData.get("centre_id") ?? "").trim();
  const dueDate = String(formData.get("due_date") ?? "").trim() || null;
  const feedbackRequired = formData.get("feedback_required") === "on";

  if (!title || !description || !centreId) {
    return { ok: false, error: "Title, description, and centre are required." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("urgent_notices").insert({
    title,
    description,
    centre_id: centreId,
    due_date: dueDate,
    feedback_required: feedbackRequired,
    created_by: profile.id,
    status: "open",
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath("/notices");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function updateNoticeStatus(noticeId: string, status: UrgentNoticeStatus) {
  const profile = await requireProfile();
  const supabase = await createClient();

  const updates: Record<string, unknown> = { status };
  if (status === "closed") {
    updates.closed_at = new Date().toISOString();
    updates.closed_by = profile.id;
  }

  const { error } = await supabase.from("urgent_notices").update(updates).eq("id", noticeId);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/notices");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function submitNoticeFeedback(noticeId: string, feedbackText: string) {
  const profile = await requireProfile();
  if (profile.role !== "site_manager") {
    return { ok: false, error: "Only site managers can submit feedback." };
  }

  const text = feedbackText.trim();
  if (!text) return { ok: false, error: "Feedback is required." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("urgent_notices")
    .update({
      feedback_text: text,
      feedback_submitted_at: new Date().toISOString(),
      feedback_submitted_by: profile.id,
      status: "awaiting_feedback",
    })
    .eq("id", noticeId);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/notices");
  revalidatePath("/dashboard");
  return { ok: true };
}
