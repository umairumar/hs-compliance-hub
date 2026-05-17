import type { ComplianceSummary } from "@/lib/database.types";
import { AlertTriangle, CheckCircle2, Clock, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

const statConfig = [
  {
    key: "rate",
    title: "Completion rate",
    getValue: (s: ComplianceSummary) => `${s.completionRate}%`,
    getDesc: (s: ComplianceSummary) => `${s.completed} of ${s.total} checks this week`,
    icon: TrendingUp,
    accent: "from-emerald-500 to-teal-600",
    iconBg: "bg-emerald-500/15 text-emerald-600",
  },
  {
    key: "pending",
    title: "Pending",
    getValue: (s: ComplianceSummary) => String(s.pending),
    getDesc: () => "Awaiting completion",
    icon: Clock,
    accent: "from-amber-400 to-orange-500",
    iconBg: "bg-amber-500/15 text-amber-600",
  },
  {
    key: "overdue",
    title: "Overdue",
    getValue: (s: ComplianceSummary) => String(s.overdue),
    getDesc: () => "Need immediate action",
    icon: AlertTriangle,
    accent: "from-red-500 to-rose-600",
    iconBg: "bg-red-500/15 text-red-600",
  },
  {
    key: "done",
    title: "Completed",
    getValue: (s: ComplianceSummary) => String(s.completed),
    getDesc: () => "Finished this week",
    icon: CheckCircle2,
    accent: "from-slate-600 to-slate-800",
    iconBg: "bg-slate-500/15 text-slate-600",
  },
] as const;

export function StatsCards({ summary }: { summary: ComplianceSummary }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {statConfig.map(({ title, getValue, getDesc, icon: Icon, accent, iconBg }) => (
        <div
          key={title}
          className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/50 transition-shadow hover:shadow-md"
        >
          <div
            className={cn(
              "pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gradient-to-br opacity-[0.08] transition-opacity group-hover:opacity-[0.14]",
              accent,
            )}
          />
          <div className="relative flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
              <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{getValue(summary)}</p>
              <p className="mt-1 text-sm text-slate-500">{getDesc(summary)}</p>
            </div>
            <div className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl", iconBg)}>
              <Icon className="h-5 w-5" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
