"use server";

import { canViewReports, requireProfile } from "@/lib/auth";
import {
  complianceReportToCsv,
  fetchComplianceReportData,
} from "@/lib/reports/compliance-data";
import { createClient } from "@/lib/supabase/server";

export async function buildComplianceReport() {
  const profile = await requireProfile();
  if (!canViewReports(profile.role)) {
    return { ok: false as const, error: "Not authorised", csv: "" };
  }

  const supabase = await createClient();
  const data = await fetchComplianceReportData(supabase);

  return { ok: true as const, csv: complianceReportToCsv(data) };
}
