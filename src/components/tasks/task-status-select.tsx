"use client";

import { updateTaskStatus } from "@/app/(app)/tasks/actions";
import type { TaskStatus } from "@/lib/database.types";
import { useRouter } from "next/navigation";
import { useState } from "react";

const statuses: TaskStatus[] = ["open", "in_progress", "completed", "cancelled"];

export function TaskStatusSelect({
  taskId,
  current,
  canEdit,
}: {
  taskId: string;
  current: TaskStatus;
  canEdit: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  if (!canEdit) {
    return <span className="text-sm capitalize text-slate-600">{current.replace("_", " ")}</span>;
  }

  async function onChange(status: string) {
    setLoading(true);
    await updateTaskStatus(taskId, status);
    setLoading(false);
    router.refresh();
  }

  return (
    <select
      value={current}
      disabled={loading}
      onChange={(e) => onChange(e.target.value)}
      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium capitalize"
    >
      {statuses.map((s) => (
        <option key={s} value={s}>
          {s.replace("_", " ")}
        </option>
      ))}
    </select>
  );
}
