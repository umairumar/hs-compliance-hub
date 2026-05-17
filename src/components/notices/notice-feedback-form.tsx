"use client";

import { submitNoticeFeedback } from "@/app/(app)/notices/actions";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function NoticeFeedbackForm({ noticeId }: { noticeId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    const res = await submitNoticeFeedback(noticeId, String(fd.get("feedback") ?? ""));
    setLoading(false);
    if (!res.ok) {
      setError(res.error ?? "Failed");
      return;
    }
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="mt-4 space-y-3 rounded-xl border border-brand-200 bg-brand-50/50 p-4">
      <label htmlFor="feedback" className="block text-sm font-medium text-slate-800">
        Submit feedback (what was done)
      </label>
      <textarea
        id="feedback"
        name="feedback"
        rows={4}
        required
        className="input-field resize-y w-full"
        placeholder="e.g. Deep clean completed 12 May; pest control booked for 15 May…"
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <Button type="submit" size="sm" disabled={loading}>
        {loading ? "Submitting…" : "Submit feedback to UK/region"}
      </Button>
    </form>
  );
}
