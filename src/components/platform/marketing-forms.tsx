"use client";

import { createEmailCampaign, sendEmailCampaign } from "@/app/platform/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { EmailCampaign } from "@/lib/database.types";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function CampaignCreateForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await createEmailCampaign(new FormData(e.currentTarget));
    setLoading(false);
    if (!res.ok) {
      setError(res.error ?? "Failed");
      return;
    }
    (e.target as HTMLFormElement).reset();
    router.refresh();
  }

  return (
    <Card className="p-6">
      <h2 className="font-semibold text-slate-900">New campaign</h2>
      <form onSubmit={onSubmit} className="mt-4 space-y-4">
        <Input label="Subject" name="subject" required />
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-700">HTML body</label>
          <textarea
            name="body_html"
            rows={6}
            required
            className="input-field w-full resize-y"
            placeholder="<p>Hello from HS Compliance Hub…</p>"
          />
        </div>
        <input type="hidden" name="audience" value="all_customers" />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <Button type="submit" disabled={loading}>
          {loading ? "Saving…" : "Save draft"}
        </Button>
      </form>
    </Card>
  );
}

export function SendCampaignButton({ campaignId }: { campaignId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleSend() {
    if (!window.confirm("Send this campaign to all active customers?")) return;
    setLoading(true);
    const res = await sendEmailCampaign(campaignId);
    setLoading(false);
    alert(res.ok ? (res.message ?? "Sent") : (res.error ?? "Failed"));
    router.refresh();
  }

  return (
    <Button type="button" size="sm" variant="secondary" disabled={loading} onClick={handleSend}>
      {loading ? "Sending…" : "Send now"}
    </Button>
  );
}

export function CampaignList({ campaigns }: { campaigns: EmailCampaign[] }) {
  return (
    <ul className="space-y-3">
      {campaigns.map((c) => (
        <li key={c.id}>
          <Card className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div>
              <p className="font-medium text-slate-900">{c.subject}</p>
              <p className="text-sm text-slate-500">
                {c.status} · {c.recipient_count} recipients
              </p>
            </div>
            {c.status === "draft" && <SendCampaignButton campaignId={c.id} />}
          </Card>
        </li>
      ))}
    </ul>
  );
}
