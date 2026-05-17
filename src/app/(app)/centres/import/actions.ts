"use server";

import { requireProfile } from "@/lib/auth";
import { parseCentresCsv, type CentreCsvRow } from "@/lib/centres/parse-csv";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export type ImportCentresResult = {
  ok: boolean;
  imported: number;
  updated: number;
  skipped: number;
  errors: string[];
};

export async function importCentresFromCsv(csvText: string): Promise<ImportCentresResult> {
  const profile = await requireProfile();
  if (profile.role !== "uk_admin") {
    return { ok: false, imported: 0, updated: 0, skipped: 0, errors: ["Only UK administrators can import centres."] };
  }

  const { rows, errors: parseErrors } = parseCentresCsv(csvText);
  if (parseErrors.length > 0 && rows.length === 0) {
    return { ok: false, imported: 0, updated: 0, skipped: 0, errors: parseErrors };
  }

  const supabase = await createClient();
  const { data: regions } = await supabase.from("regions").select("id, code");
  const regionByCode = new Map(
    (regions ?? []).map((r) => [r.code.toUpperCase(), r.id]),
  );

  const result: ImportCentresResult = {
    ok: true,
    imported: 0,
    updated: 0,
    skipped: 0,
    errors: [...parseErrors],
  };

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const lineNum = i + 2;
    const err = await upsertCentreRow(supabase, row, regionByCode, lineNum);
    if (err === "imported") result.imported++;
    else if (err === "updated") result.updated++;
    else if (err === "skipped") result.skipped++;
    else if (err) result.errors.push(err);
  }

  result.ok = result.errors.length === 0 || result.imported + result.updated > 0;
  revalidatePath("/centres");
  revalidatePath("/regions");
  revalidatePath("/dashboard");

  return result;
}

async function upsertCentreRow(
  supabase: Awaited<ReturnType<typeof createClient>>,
  row: CentreCsvRow,
  regionByCode: Map<string, string>,
  lineNum: number,
): Promise<"imported" | "updated" | "skipped" | string> {
  const regionId = regionByCode.get(row.region_code);
  if (!regionId) {
    return `Row ${lineNum}: unknown region_code "${row.region_code}". Use a code from the regions table.`;
  }

  const { data: existing } = await supabase
    .from("centres")
    .select("id")
    .eq("code", row.code)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("centres")
      .update({
        region_id: regionId,
        name: row.name,
        city: row.city,
        postcode: row.postcode,
        is_active: true,
      })
      .eq("id", existing.id);

    if (error) return `Row ${lineNum} (${row.code}): ${error.message}`;
    return "updated";
  }

  const { error } = await supabase.from("centres").insert({
    region_id: regionId,
    name: row.name,
    code: row.code,
    city: row.city,
    postcode: row.postcode,
    is_active: true,
  });

  if (error) {
    if (error.code === "23505") return `Row ${lineNum} (${row.code}): duplicate centre code.`;
    return `Row ${lineNum} (${row.code}): ${error.message}`;
  }

  return "imported";
}
