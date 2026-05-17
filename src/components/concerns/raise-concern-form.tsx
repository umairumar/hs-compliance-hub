"use client";

import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function RaiseConcernForm({ centreId }: { centreId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const form = new FormData(e.currentTarget);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setError("You must be signed in.");
      setLoading(false);
      return;
    }

    const { error: insertError } = await supabase.from("concerns").insert({
      centre_id: centreId,
      raised_by: user.id,
      title: String(form.get("title")),
      description: String(form.get("description")),
      priority: String(form.get("priority")),
    });

    if (insertError) {
      setError(insertError.message);
      setLoading(false);
      return;
    }

    router.push("/concerns");
    router.refresh();
  }

  return (
    <Card className="max-w-xl">
      <form onSubmit={handleSubmit} className="space-y-5">
        <Input
          label="Title"
          id="title"
          name="title"
          required
          placeholder="Brief summary of the concern"
        />
        <div className="space-y-1.5">
          <label htmlFor="description" className="block text-sm font-medium text-slate-700">
            Description
          </label>
          <textarea
            id="description"
            name="description"
            required
            rows={5}
            placeholder="What happened? Where? Who is affected?"
            className="input-field resize-y"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="priority" className="block text-sm font-medium text-slate-700">
            Priority
          </label>
          <select id="priority" name="priority" className="input-field" defaultValue="medium">
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
        </div>
        {error && (
          <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
        )}
        <Button type="submit" disabled={loading} className="w-full sm:w-auto">
          {loading ? "Submitting…" : "Raise concern"}
        </Button>
      </form>
    </Card>
  );
}
