import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { ComplianceReportData } from "./compliance-data";

export function buildCompliancePdf(data: ComplianceReportData): Uint8Array {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const margin = 14;
  let y = margin;

  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text("HS Compliance Hub", margin, y);
  y += 8;

  doc.setFontSize(11);
  doc.setTextColor(71, 85, 105);
  doc.text("Weekly health & safety compliance report", margin, y);
  y += 6;
  doc.text(`Week: ${data.weekStart} to ${data.weekEnd}`, margin, y);
  y += 5;
  doc.text(`Generated: ${new Date(data.generatedAt).toLocaleString("en-GB")}`, margin, y);
  y += 10;

  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text("UK summary", margin, y);
  y += 6;

  doc.setFontSize(10);
  doc.setTextColor(51, 65, 85);
  const uk = data.ukSummary;
  doc.text(
    `Checks: ${uk.completed}/${uk.total} complete (${uk.completionRate}%) · Pending: ${uk.pending} · Overdue: ${uk.overdue}`,
    margin,
    y,
  );
  y += 5;
  doc.text(`Open concerns: ${data.openConcerns.length} · Open urgent notices: ${data.openNotices.length}`, margin, y);
  y += 8;

  autoTable(doc, {
    startY: y,
    head: [["Region", "Centre", "Name", "Total", "Done", "Pending", "Overdue", "%"]],
    body: data.centreRows.map((r) => [
      r.regionCode,
      r.centreCode,
      r.centreName.length > 28 ? `${r.centreName.slice(0, 26)}…` : r.centreName,
      String(r.summary.total),
      String(r.summary.completed),
      String(r.summary.pending),
      String(r.summary.overdue),
      String(r.summary.completionRate),
    ]),
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [13, 148, 136], textColor: 255 },
    margin: { left: margin, right: margin },
    theme: "striped",
  });

  y = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 40;
  y += 10;

  if (data.openConcerns.length > 0) {
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text("Open concerns", margin, y);
    y += 4;

    autoTable(doc, {
      startY: y,
      head: [["Centre", "Title", "Status", "Priority"]],
      body: data.openConcerns.map((c) => [
        c.centreCode,
        c.title.length > 40 ? `${c.title.slice(0, 38)}…` : c.title,
        c.status,
        c.priority,
      ]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [220, 38, 38] },
      margin: { left: margin, right: margin },
    });

    y = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 20;
    y += 10;
  }

  if (data.openNotices.length > 0) {
    if (y > 250) {
      doc.addPage();
      y = margin;
    }

    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text("Open urgent notices", margin, y);
    y += 4;

    autoTable(doc, {
      startY: y,
      head: [["Centre", "Title", "Status", "Due"]],
      body: data.openNotices.map((n) => [
        n.centreCode,
        n.title.length > 40 ? `${n.title.slice(0, 38)}…` : n.title,
        n.status.replace("_", " "),
        n.dueDate ?? "—",
      ]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [185, 28, 28] },
      margin: { left: margin, right: margin },
    });
  }

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `HS Compliance Hub · Page ${i} of ${pageCount}`,
      doc.internal.pageSize.getWidth() / 2,
      doc.internal.pageSize.getHeight() - 8,
      { align: "center" },
    );
  }

  return new Uint8Array(doc.output("arraybuffer"));
}
