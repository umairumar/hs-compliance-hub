"use client";

import { updateNoticeStatus } from "@/app/(app)/notices/actions";
import type { UrgentNoticeStatus } from "@/lib/database.types";
import { useRouter } from "next/navigation";

const options: { value: UrgentNoticeStatus; label: string }[] = [
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In progress" },
  { value: "awaiting_feedback", label: "Awaiting feedback" },
  { value: "closed", label: "Closed" },
];

export function NoticeStatusSelect({
  noticeId,
  current,
  canEdit,
}: {
  noticeId: string;
  current: UrgentNoticeStatus;
  canEdit: boolean;
}) {
  const router = useRouter();

  if (!canEdit) {
    return (
      <span className="rounded-lg bg-red-100 px-2.5 py-1 text-xs font-semibold uppercase text-red-800">
        {current.replace("_", " ")}
      </span>
    );
  }

  return (
    <select
      className="input-field text-sm"
      value={current}
      onChange={async (e) => {
        await updateNoticeStatus(noticeId, e.target.value as UrgentNoticeStatus);
        router.refresh();
      }}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
