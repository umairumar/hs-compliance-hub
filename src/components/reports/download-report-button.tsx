"use client";

import { buildComplianceReport } from "@/app/(app)/reports/actions";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { useState } from "react";

export function DownloadReportButton() {
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    setLoading(true);
    const res = await buildComplianceReport();
    setLoading(false);
    if (!res.ok) {
      alert(res.error ?? "Failed to build report");
      return;
    }
    const blob = new Blob([res.csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hs-compliance-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Button type="button" onClick={handleClick} disabled={loading}>
      <Download className="h-4 w-4" />
      {loading ? "Building…" : "Download CSV report"}
    </Button>
  );
}
