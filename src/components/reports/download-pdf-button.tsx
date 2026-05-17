"use client";

import { Button } from "@/components/ui/button";
import { FileText } from "lucide-react";
import { useState } from "react";

export function DownloadPdfButton() {
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    setLoading(true);
    try {
      const res = await fetch("/api/reports/pdf");
      if (!res.ok) {
        const text = await res.text();
        alert(text === "Forbidden" ? "You are not allowed to download this report." : "Failed to generate PDF.");
        return;
      }
      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition");
      const match = disposition?.match(/filename="(.+)"/);
      const filename = match?.[1] ?? `hs-compliance-report-${new Date().toISOString().slice(0, 10)}.pdf`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button type="button" variant="secondary" onClick={handleClick} disabled={loading}>
      <FileText className="h-4 w-4" />
      {loading ? "Generating PDF…" : "Download PDF"}
    </Button>
  );
}
