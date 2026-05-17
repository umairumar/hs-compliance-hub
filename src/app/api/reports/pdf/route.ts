import { canViewReports } from "@/lib/auth";
import { buildCompliancePdf } from "@/lib/reports/build-pdf";
import { fetchComplianceReportData } from "@/lib/reports/compliance-data";
import { createClient } from "@/lib/supabase/server";
import type { UserRole } from "@/lib/database.types";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || !canViewReports(profile.role as UserRole)) {
    return new Response("Forbidden", { status: 403 });
  }

  const reportData = await fetchComplianceReportData(supabase);
  const pdf = buildCompliancePdf(reportData);
  const filename = `hs-compliance-report-${reportData.weekStart}.pdf`;

  return new Response(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
