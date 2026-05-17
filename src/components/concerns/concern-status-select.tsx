"use client";

import { updateConcernStatus } from "@/app/(app)/concerns/actions";
import type { ConcernStatus } from "@/lib/database.types";
import { useRouter } from "next/navigation";
import { useState } from "react";

const statuses: ConcernStatus[] = ["open", "in_review", "resolved", "closed"];

export function ConcernStatusSelect({
  concernId,
  current,
}: {
  concernId: string;
  current: ConcernStatus;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function onChange(status: string) {
    setLoading(true);
    await updateConcernStatus(concernId, status);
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
