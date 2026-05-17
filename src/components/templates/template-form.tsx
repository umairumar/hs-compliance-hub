"use client";

import { saveCheckTemplate } from "@/app/(app)/templates/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { CheckTemplate } from "@/lib/database.types";
import { useState } from "react";

export function TemplateForm({ template }: { template?: CheckTemplate }) {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await saveCheckTemplate(new FormData(e.currentTarget));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
      setLoading(false);
    }
  }

  return (
    <Card className="max-w-xl p-6">
      <form onSubmit={onSubmit} className="space-y-4">
        {template && <input type="hidden" name="id" value={template.id} />}
        <Input label="Title" name="title" required defaultValue={template?.title} />
        <div className="space-y-1.5">
          <label htmlFor="description" className="block text-sm font-medium text-slate-700">
            Description
          </label>
          <textarea
            id="description"
            name="description"
            rows={3}
            className="input-field resize-y"
            defaultValue={template?.description ?? ""}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="frequency" className="block text-sm font-medium text-slate-700">
            Frequency
          </label>
          <select
            id="frequency"
            name="frequency"
            className="input-field"
            defaultValue={template?.frequency ?? "daily"}
            required
          >
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly (generated on 1st of month)</option>
          </select>
        </div>
        <Input
          label="UK standard reference (optional)"
          name="uk_standard_ref"
          defaultValue={template?.uk_standard_ref ?? ""}
        />
        <Input
          label="Sort order"
          name="sort_order"
          type="number"
          defaultValue={String(template?.sort_order ?? 0)}
        />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="is_active" defaultChecked={template?.is_active ?? true} />
          Active template
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <Button type="submit" disabled={loading}>
          {loading ? "Saving…" : template ? "Save changes" : "Create template"}
        </Button>
      </form>
    </Card>
  );
}
