import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/layout/empty-state";
import type { CheckInstance } from "@/lib/database.types";
import { statusColour } from "@/lib/compliance";
import { formatDate } from "@/lib/utils";
import { CompleteCheckButton } from "./complete-check-button";
import { CheckSquare } from "lucide-react";

export function CheckList({
  instances,
  canComplete,
}: {
  instances: CheckInstance[];
  canComplete: boolean;
}) {
  if (instances.length === 0) {
    return (
      <EmptyState
        icon={CheckSquare}
        title="No checks due"
        description="Scheduled daily and weekly checks will appear here once check instances are generated for your centres."
      />
    );
  }

  return (
    <ul className="space-y-3">
      {instances.map((instance) => (
        <li key={instance.id}>
          <Card className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-slate-900">
                {instance.check_templates?.title ?? "Check"}
              </p>
              <p className="mt-1 flex flex-wrap gap-x-2 gap-y-1 text-sm text-slate-500">
                <span>Due {formatDate(instance.due_date)}</span>
                {instance.check_templates?.frequency && (
                  <>
                    <span className="text-slate-300">·</span>
                    <span className="capitalize">{instance.check_templates.frequency}</span>
                  </>
                )}
                {instance.centres?.name && (
                  <>
                    <span className="text-slate-300">·</span>
                    <span>{instance.centres.name}</span>
                  </>
                )}
              </p>
              {instance.notes && (
                <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
                  {instance.notes}
                </p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Badge className={statusColour(instance.status)}>{instance.status}</Badge>
              {canComplete && instance.status === "pending" && (
                <CompleteCheckButton instanceId={instance.id} />
              )}
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}
