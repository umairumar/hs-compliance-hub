import type { CheckInstance, ComplianceSummary } from "@/lib/database.types";

export function summariseChecks(instances: CheckInstance[]): ComplianceSummary {
  const total = instances.length;
  const completed = instances.filter((i) => i.status === "completed").length;
  const overdue = instances.filter((i) => i.status === "overdue").length;
  const pending = instances.filter((i) => i.status === "pending").length;

  return {
    total,
    completed,
    pending,
    overdue,
    completionRate: total === 0 ? 100 : Math.round((completed / total) * 100),
  };
}

export function statusColour(status: string): string {
  switch (status) {
    case "completed":
    case "resolved":
    case "closed":
      return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20";
    case "overdue":
    case "critical":
      return "bg-red-50 text-red-700 ring-1 ring-red-600/20";
    case "in_review":
    case "in_progress":
      return "bg-amber-50 text-amber-800 ring-1 ring-amber-600/20";
    case "high":
      return "bg-orange-50 text-orange-700 ring-1 ring-orange-600/20";
    case "medium":
      return "bg-sky-50 text-sky-700 ring-1 ring-sky-600/20";
    default:
      return "bg-slate-100 text-slate-600 ring-1 ring-slate-300/50";
  }
}
