"use client";

import { generateCheckInstances } from "./actions";
import { formatGenerateResult, ukTodayIso, type GenerateChecksResult } from "@/lib/checks/generation";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { CalendarClock, CheckCircle2, AlertCircle } from "lucide-react";
import { useState } from "react";

export function GenerateChecksPanel() {
  const [targetDate, setTargetDate] = useState(ukTodayIso());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GenerateChecksResult | null>(null);

  async function runGenerate() {
    setLoading(true);
    setError(null);
    setResult(null);
    const res = await generateCheckInstances(targetDate);
    setLoading(false);
    if (!res.ok) {
      setError(res.error ?? "Generation failed");
      return;
    }
    setResult(res.result ?? null);
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardTitle className="flex items-center gap-2">
          <CalendarClock className="h-5 w-5 text-brand-600" />
          Generate check instances
        </CardTitle>
        <CardDescription className="mt-2">
          Creates pending checks for every <strong>active centre</strong> from active templates.
          Daily templates use the target date; weekly templates use the Monday of that week.
          Also marks past-due pending checks as overdue.
        </CardDescription>

        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Input
              label="Target date (UK)"
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
            />
          </div>
          <Button type="button" onClick={runGenerate} disabled={loading} size="lg">
            {loading ? "Generating…" : "Generate checks"}
          </Button>
        </div>
      </Card>

      {error && (
        <Card className="border-red-200 bg-red-50/50">
          <div className="flex gap-3">
            <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
            <p className="text-sm text-red-700">{error}</p>
          </div>
        </Card>
      )}

      {result && (
        <Card className="border-emerald-200 bg-emerald-50/50">
          <div className="flex gap-3">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <div>
              <CardTitle>Generation complete</CardTitle>
              <p className="mt-2 text-sm text-slate-600">{formatGenerateResult(result)}</p>
            </div>
          </div>
        </Card>
      )}

      <Card className="border-slate-200 bg-slate-50/80">
        <CardTitle className="text-base">Automate daily (optional)</CardTitle>
        <CardDescription className="mt-2">
          Schedule a daily call to{" "}
          <code className="rounded bg-white px-1.5 py-0.5 text-xs">GET /api/cron/generate-checks</code>{" "}
          with header{" "}
          <code className="rounded bg-white px-1.5 py-0.5 text-xs">Authorization: Bearer CRON_SECRET</code>.
          Set <code className="text-xs">CRON_SECRET</code> and{" "}
          <code className="text-xs">SUPABASE_SERVICE_ROLE_KEY</code> in your hosting environment.
        </CardDescription>
      </Card>
    </div>
  );
}
