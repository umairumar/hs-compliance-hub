"use server";

import { requireProfile } from "@/lib/auth";
import type { GenerateChecksResult } from "@/lib/checks/generation";
import { ukTodayIso } from "@/lib/checks/generation";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function generateCheckInstances(
  targetDate?: string,
): Promise<{ ok: boolean; result?: GenerateChecksResult; error?: string }> {
  const profile = await requireProfile();
  if (profile.role !== "uk_admin") {
    return { ok: false, error: "Only UK administrators can generate checks." };
  }

  const date = targetDate || ukTodayIso();
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("generate_check_instances", {
    target_date: date,
  });

  if (error) {
    return {
      ok: false,
      error: error.message.includes("function")
        ? `${error.message} — run supabase/migrations/20260516140000_check_generation_and_centre_import.sql in Supabase SQL Editor.`
        : error.message,
    };
  }

  revalidatePath("/dashboard");
  revalidatePath("/checks");

  return { ok: true, result: data as GenerateChecksResult };
}
