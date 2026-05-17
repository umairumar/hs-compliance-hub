import { summariseChecks } from "@/lib/compliance";
import type { ComplianceSummary, CheckInstance } from "@/lib/database.types";
import type { SupabaseClient } from "@supabase/supabase-js";
import { endOfWeek, format, startOfWeek } from "date-fns";

export type CentreComplianceRow = {
  regionName: string;
  regionCode: string;
  centreCode: string;
  centreName: string;
  summary: ComplianceSummary;
};

export type ComplianceReportData = {
  weekStart: string;
  weekEnd: string;
  generatedAt: string;
  ukSummary: ComplianceSummary;
  centreRows: CentreComplianceRow[];
  openConcerns: {
    title: string;
    status: string;
    priority: string;
    centreCode: string;
    createdAt: string;
  }[];
  openNotices: {
    title: string;
    status: string;
    centreCode: string;
    dueDate: string | null;
  }[];
};

export async function fetchComplianceReportData(
  supabase: SupabaseClient,
): Promise<ComplianceReportData> {
  const weekStart = format(startOfWeek(new Date(), { weekStartsOn: 1 }), "yyyy-MM-dd");
  const weekEnd = format(endOfWeek(new Date(), { weekStartsOn: 1 }), "yyyy-MM-dd");

  const [{ data: regions }, { data: centres }, { data: checks }, { data: concerns }, { data: notices }] =
    await Promise.all([
      supabase.from("regions").select("id, name, code").order("name"),
      supabase.from("centres").select("id, name, code, region_id").eq("is_active", true),
      supabase
        .from("check_instances")
        .select("*, centres(name, code, region_id)")
        .gte("due_date", weekStart)
        .lte("due_date", weekEnd),
      supabase
        .from("concerns")
        .select("id, title, status, priority, created_at, centres(code)")
        .in("status", ["open", "in_review"]),
      supabase
        .from("urgent_notices")
        .select("id, title, status, due_date, centres(code)")
        .neq("status", "closed"),
    ]);

  const centreRows: CentreComplianceRow[] = [];

  for (const region of regions ?? []) {
    const regionCentres = (centres ?? []).filter((c) => c.region_id === region.id);
    for (const centre of regionCentres) {
      const centreChecks = (checks ?? []).filter(
        (c) => (c as CheckInstance).centre_id === centre.id,
      ) as CheckInstance[];
      centreRows.push({
        regionName: region.name,
        regionCode: region.code,
        centreCode: centre.code,
        centreName: centre.name,
        summary: summariseChecks(centreChecks),
      });
    }
  }

  const allChecks = (checks ?? []) as CheckInstance[];

  return {
    weekStart,
    weekEnd,
    generatedAt: new Date().toISOString(),
    ukSummary: summariseChecks(allChecks),
    centreRows,
    openConcerns: (concerns ?? []).map((c) => ({
      title: c.title,
      status: c.status,
      priority: c.priority,
      centreCode: (c.centres as { code?: string } | null)?.code ?? "—",
      createdAt: c.created_at,
    })),
    openNotices: (notices ?? []).map((n) => ({
      title: n.title,
      status: n.status,
      centreCode: (n.centres as { code?: string } | null)?.code ?? "—",
      dueDate: n.due_date,
    })),
  };
}

export function complianceReportToCsv(data: ComplianceReportData): string {
  const lines: string[] = [
    "HS Compliance Hub — Weekly report",
    `Generated,${data.generatedAt}`,
    `Week,${data.weekStart} to ${data.weekEnd}`,
    "",
    "Region,Centre code,Centre name,Checks total,Completed,Pending,Overdue,Completion %",
  ];

  for (const row of data.centreRows) {
    const s = row.summary;
    lines.push(
      [
        row.regionName,
        row.centreCode,
        row.centreName,
        s.total,
        s.completed,
        s.pending,
        s.overdue,
        s.completionRate,
      ].join(","),
    );
  }

  lines.push("", "Open concerns,Centre,Title,Status,Priority,Created");
  for (const c of data.openConcerns) {
    lines.push(
      [`"${c.centreCode}"`, `"${c.title.replace(/"/g, '""')}"`, c.status, c.priority, c.createdAt].join(
        ",",
      ),
    );
  }

  lines.push("", "Open urgent notices,Centre,Title,Status,Due");
  for (const n of data.openNotices) {
    lines.push(
      [`"${n.centreCode}"`, `"${n.title.replace(/"/g, '""')}"`, n.status, n.dueDate ?? ""].join(","),
    );
  }

  return lines.join("\n");
}
