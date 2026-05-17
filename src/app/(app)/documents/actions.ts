"use server";

import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
export async function getDocumentDownloadUrl(storagePath: string) {
  await requireProfile();
  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from("hs-documents")
    .createSignedUrl(storagePath, 60 * 10);

  if (error) return { ok: false as const, error: error.message };
  return { ok: true as const, url: data.signedUrl };
}
