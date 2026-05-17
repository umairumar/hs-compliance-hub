"use client";

import { importCentresFromCsv, type ImportCentresResult } from "./actions";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Upload, FileSpreadsheet, CheckCircle2, AlertCircle } from "lucide-react";
import { useState } from "react";

export function ImportCentresForm() {
  const [csv, setCsv] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ImportCentresResult | null>(null);

  async function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setResult(null);
    const text = await file.text();
    setCsv(text);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!csv.trim()) return;
    setLoading(true);
    setResult(null);
    const res = await importCentresFromCsv(csv);
    setResult(res);
    setLoading(false);
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardTitle className="flex items-center gap-2">
          <FileSpreadsheet className="h-5 w-5 text-brand-600" />
          CSV format
        </CardTitle>
        <CardDescription className="mt-2">
          Required columns: <code className="text-xs">region_code</code>,{" "}
          <code className="text-xs">name</code>, <code className="text-xs">code</code>. Optional:{" "}
          <code className="text-xs">city</code>, <code className="text-xs">postcode</code>.
          Region codes must match your regions table (e.g. LSE, MID, NW).
        </CardDescription>
        <pre className="mt-4 overflow-x-auto rounded-xl bg-slate-900 p-4 text-xs text-slate-100">
{`region_code,name,code,city,postcode
LSE,Example Centre,LSE-001,London,SW1A 1AA`}
        </pre>
      </Card>

      <form onSubmit={onSubmit}>
        <Card>
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/50 px-6 py-10 transition-colors hover:border-brand-400 hover:bg-brand-50/30">
            <Upload className="mb-3 h-10 w-10 text-slate-400" />
            <span className="text-sm font-medium text-slate-700">
              {fileName ?? "Choose a CSV file or drop it here"}
            </span>
            <span className="mt-1 text-xs text-slate-400">.csv up to ~5MB</span>
            <input
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              onChange={onFileChange}
            />
          </label>

          {csv && (
            <p className="mt-4 text-sm text-slate-500">
              Loaded {csv.split(/\r?\n/).filter((l) => l.trim()).length - 1} data row(s)
              {fileName ? ` from ${fileName}` : ""}.
            </p>
          )}

          <Button type="submit" disabled={loading || !csv.trim()} className="mt-6">
            {loading ? "Importing…" : "Import centres"}
          </Button>
        </Card>
      </form>

      {result && (
        <Card
          className={
            result.ok
              ? "border-emerald-200 bg-emerald-50/50"
              : "border-red-200 bg-red-50/50"
          }
        >
          <div className="flex items-start gap-3">
            {result.ok ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
            )}
            <div className="min-w-0 flex-1">
              <CardTitle>
                {result.ok ? "Import complete" : "Import finished with issues"}
              </CardTitle>
              <p className="mt-2 text-sm text-slate-600">
                {result.imported} new · {result.updated} updated · {result.skipped} skipped
              </p>
              {result.errors.length > 0 && (
                <ul className="mt-3 max-h-48 space-y-1 overflow-y-auto text-sm text-red-700">
                  {result.errors.map((err) => (
                    <li key={err}>{err}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
