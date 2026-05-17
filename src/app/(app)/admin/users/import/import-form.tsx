"use client";

import { importUsersFromCsv, type ImportUsersResult } from "./actions";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Upload, FileSpreadsheet, CheckCircle2, AlertCircle } from "lucide-react";
import { useState } from "react";

export function ImportUsersForm() {
  const [csv, setCsv] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ImportUsersResult | null>(null);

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
    const res = await importUsersFromCsv(csv);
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
          Required: <code className="text-xs">email</code>, <code className="text-xs">full_name</code>,{" "}
          <code className="text-xs">password</code> (min 8 chars). Optional:{" "}
          <code className="text-xs">role</code> (default <code className="text-xs">site_manager</code>
          ), <code className="text-xs">region_code</code>, <code className="text-xs">centre_code</code>.
          Site managers need a valid <code className="text-xs">centre_code</code> from your centres
          table.
        </CardDescription>
        <pre className="mt-4 overflow-x-auto rounded-xl bg-slate-900 p-4 text-xs text-slate-100">
{`email,full_name,password,role,region_code,centre_code
site.lse001@yourorg.org,LSE Centre Manager,ChangeMe123!,site_manager,LSE,LSE-001
site.mid015@yourorg.org,Midlands Site Lead,ChangeMe123!,site_manager,MID,MID-015`}
        </pre>
        <p className="mt-3 text-xs text-amber-800">
          Users should change passwords after first login. Existing emails are skipped.
        </p>
      </Card>

      <form onSubmit={onSubmit}>
        <Card>
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/50 px-6 py-10 transition-colors hover:border-brand-400 hover:bg-brand-50/30">
            <Upload className="mb-3 h-10 w-10 text-slate-400" />
            <span className="text-sm font-medium text-slate-700">
              {fileName ?? "Choose a CSV file"}
            </span>
            <input type="file" accept=".csv,text/csv" className="sr-only" onChange={onFileChange} />
          </label>

          {csv && (
            <p className="mt-4 text-sm text-slate-500">
              Loaded {Math.max(0, csv.split(/\r?\n/).filter((l) => l.trim()).length - 1)} user row(s)
              {fileName ? ` from ${fileName}` : ""}.
            </p>
          )}

          <Button type="submit" disabled={loading || !csv.trim()} className="mt-6">
            {loading ? "Creating accounts…" : "Import users"}
          </Button>
        </Card>
      </form>

      {result && (
        <Card
          className={
            result.ok ? "border-emerald-200 bg-emerald-50/50" : "border-red-200 bg-red-50/50"
          }
        >
          <div className="flex items-start gap-3">
            {result.ok ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
            )}
            <div className="min-w-0 flex-1">
              <CardTitle>{result.ok ? "Import complete" : "Import finished with issues"}</CardTitle>
              <p className="mt-2 text-sm text-slate-600">
                {result.created} created · {result.skipped} skipped (already exist)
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
