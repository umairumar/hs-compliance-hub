"use server";

import { requireRole } from "@/lib/auth";
import { parseUsersCsv, type UserCsvRow } from "@/lib/users/parse-csv";
import { createAdminClient, hasAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export type ImportUsersResult = {
  ok: boolean;
  created: number;
  skipped: number;
  errors: string[];
};

export async function importUsersFromCsv(csvText: string): Promise<ImportUsersResult> {
  await requireRole("uk_admin");

  if (!hasAdminClient()) {
    return {
      ok: false,
      created: 0,
      skipped: 0,
      errors: ["SUPABASE_SERVICE_ROLE_KEY is required for bulk user import."],
    };
  }

  const { rows, errors: parseErrors } = parseUsersCsv(csvText);
  if (parseErrors.length > 0 && rows.length === 0) {
    return { ok: false, created: 0, skipped: 0, errors: parseErrors };
  }

  const supabase = await createClient();
  const [{ data: regions }, { data: centres }] = await Promise.all([
    supabase.from("regions").select("id, code"),
    supabase.from("centres").select("id, code, region_id"),
  ]);

  const regionByCode = new Map((regions ?? []).map((r) => [r.code.toUpperCase(), r.id]));
  const centreByCode = new Map((centres ?? []).map((c) => [c.code.toUpperCase(), c]));

  const admin = createAdminClient();
  const result: ImportUsersResult = {
    ok: true,
    created: 0,
    skipped: 0,
    errors: [...parseErrors],
  };

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const lineNum = i + 2;
    const err = await createUserRow(admin, row, regionByCode, centreByCode, lineNum);
    if (err === "created") result.created++;
    else if (err === "skipped") result.skipped++;
    else if (err) result.errors.push(err);
  }

  result.ok = result.errors.length === 0 || result.created > 0;
  revalidatePath("/admin/users");

  return result;
}

async function createUserRow(
  admin: ReturnType<typeof createAdminClient>,
  row: UserCsvRow,
  regionByCode: Map<string, string>,
  centreByCode: Map<string, { id: string; region_id: string }>,
  lineNum: number,
): Promise<"created" | "skipped" | string> {
  let regionId: string | null = null;
  let centreId: string | null = null;

  if (row.role === "site_manager" && row.centre_code) {
    const centre = centreByCode.get(row.centre_code);
    if (!centre) {
      return `Row ${lineNum}: unknown centre_code "${row.centre_code}".`;
    }
    centreId = centre.id;
    if (row.region_code) {
      const regionIdFromCode = regionByCode.get(row.region_code);
      if (regionIdFromCode && regionIdFromCode !== centre.region_id) {
        return `Row ${lineNum}: region_code does not match centre's region.`;
      }
    }
    regionId = null;
  } else if (row.role === "region_manager" && row.region_code) {
    regionId = regionByCode.get(row.region_code) ?? null;
    if (!regionId) {
      return `Row ${lineNum}: unknown region_code "${row.region_code}".`;
    }
  }

  const { data: existingProfile } = await admin
    .from("profiles")
    .select("id")
    .eq("email", row.email)
    .maybeSingle();

  if (existingProfile) {
    return "skipped";
  }

  const { data: authData, error: authError } = await admin.auth.admin.createUser({
    email: row.email,
    password: row.password,
    email_confirm: true,
    user_metadata: { full_name: row.full_name },
  });

  if (authError || !authData.user) {
    return `Row ${lineNum} (${row.email}): ${authError?.message ?? "auth create failed"}.`;
  }

  const { error: profileError } = await admin.from("profiles").insert({
    id: authData.user.id,
    email: row.email,
    full_name: row.full_name,
    role: row.role,
    region_id: regionId,
    centre_id: centreId,
    is_active: true,
  });

  if (profileError) {
    await admin.auth.admin.deleteUser(authData.user.id);
    return `Row ${lineNum} (${row.email}): ${profileError.message}`;
  }

  return "created";
}
