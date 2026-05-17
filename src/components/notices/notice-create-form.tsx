"use client";

import { createUrgentNotice } from "@/app/(app)/notices/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function NoticeCreateForm({
  centres,
}: {
  centres: { id: string; name: string; code: string }[];
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await createUrgentNotice(new FormData(e.currentTarget));
    setLoading(false);
    if (!res.ok) {
      setError(res.error ?? "Failed");
      return;
    }
    router.push("/notices");
    router.refresh();
  }

  return (
    <Card className="max-w-xl border-red-200/80 p-6">
      <form onSubmit={onSubmit} className="space-y-4">
        <Input
          label="Title"
          name="title"
          required
          placeholder="e.g. Health & hygiene improvement notice"
        />
        <div className="space-y-1.5">
          <label htmlFor="description" className="block text-sm font-medium text-slate-700">
            Required actions
          </label>
          <textarea
            id="description"
            name="description"
            rows={5}
            required
            className="input-field resize-y"
            placeholder="Detail what must be done (e.g. deep clean, book pest control surveyor)…"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="centre_id" className="block text-sm font-medium text-slate-700">
            Centre
          </label>
          <select id="centre_id" name="centre_id" required className="input-field">
            <option value="">Select centre…</option>
            {centres.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.code})
              </option>
            ))}
          </select>
        </div>
        <Input label="Due date" name="due_date" type="date" />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="feedback_required" defaultChecked />
          Site must submit feedback when actions are complete
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <Button type="submit" disabled={loading}>
          {loading ? "Issuing…" : "Issue urgent notice"}
        </Button>
      </form>
    </Card>
  );
}
