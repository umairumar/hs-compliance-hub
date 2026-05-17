"use client";

import { createTask } from "@/app/(app)/tasks/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function TaskCreateForm({
  centres,
  regions,
}: {
  centres: { id: string; name: string; code: string }[];
  regions: { id: string; name: string; code: string }[];
}) {
  const router = useRouter();
  const [assignType, setAssignType] = useState<"centre" | "region">("centre");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const formData = new FormData(e.currentTarget);
    if (assignType === "centre") {
      formData.set("region_id", "");
    } else {
      formData.set("centre_id", "");
    }
    const res = await createTask(formData);
    setLoading(false);
    if (!res.ok) {
      setError(res.error ?? "Failed to create task");
      return;
    }
    router.push("/tasks");
    router.refresh();
  }

  return (
    <Card className="max-w-xl">
      <form onSubmit={onSubmit} className="space-y-4">
        <Input label="Title" name="title" required placeholder="e.g. Update fire drill records" />
        <div className="space-y-1.5">
          <label htmlFor="description" className="block text-sm font-medium text-slate-700">
            Description
          </label>
          <textarea
            id="description"
            name="description"
            rows={4}
            className="input-field resize-y"
            placeholder="What needs to be done?"
          />
        </div>
        <Input label="Due date" name="due_date" type="date" />

        <div className="space-y-2">
          <p className="text-sm font-medium text-slate-700">Assign to</p>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                checked={assignType === "centre"}
                onChange={() => setAssignType("centre")}
              />
              Centre
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                checked={assignType === "region"}
                onChange={() => setAssignType("region")}
              />
              Region
            </label>
          </div>
        </div>

        {assignType === "centre" ? (
          <div className="space-y-1.5">
            <label htmlFor="centre_id" className="block text-sm font-medium text-slate-700">
              Centre
            </label>
            <select id="centre_id" name="centre_id" required className="input-field">
              <option value="">Select…</option>
              {centres.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="space-y-1.5">
            <label htmlFor="region_id" className="block text-sm font-medium text-slate-700">
              Region
            </label>
            <select id="region_id" name="region_id" required className="input-field">
              <option value="">Select…</option>
              {regions.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.code})
                </option>
              ))}
            </select>
          </div>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}
        <Button type="submit" disabled={loading}>
          {loading ? "Creating…" : "Create task"}
        </Button>
      </form>
    </Card>
  );
}
