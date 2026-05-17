"use client";

import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function DocumentUploadForm({
  centreId,
  canPickCentre,
  centres,
}: {
  centreId: string | null;
  canPickCentre: boolean;
  centres?: { id: string; name: string; code: string }[];
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedCentre, setSelectedCentre] = useState(centreId ?? "");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const form = new FormData(e.currentTarget);
    const file = form.get("file") as File | null;
    const title = String(form.get("title") || "").trim();
    const category = String(form.get("category") || "general").trim();
    const targetCentreId = canPickCentre ? selectedCentre : centreId;

    if (!file?.size) {
      setError("Choose a file to upload.");
      setLoading(false);
      return;
    }
    if (!title) {
      setError("Enter a document title.");
      setLoading(false);
      return;
    }
    if (!targetCentreId) {
      setError("Select a centre.");
      setLoading(false);
      return;
    }

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setError("You must be signed in.");
      setLoading(false);
      return;
    }

    const docId = crypto.randomUUID();
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storagePath = `centre/${targetCentreId}/${docId}/${safeName}`;

    const { error: uploadError } = await supabase.storage
      .from("hs-documents")
      .upload(storagePath, file, { upsert: false });

    if (uploadError) {
      setError(
        uploadError.message.includes("Bucket")
          ? `${uploadError.message} — create the hs-documents bucket and run migration 20260516150000_launch_tasks_documents_storage.sql`
          : uploadError.message,
      );
      setLoading(false);
      return;
    }

    const { error: metaError } = await supabase.from("documents").insert({
      id: docId,
      centre_id: targetCentreId,
      region_id: null,
      uploaded_by: user.id,
      title,
      category,
      storage_path: storagePath,
      file_name: file.name,
      mime_type: file.type || null,
      file_size_bytes: file.size,
    });

    if (metaError) {
      await supabase.storage.from("hs-documents").remove([storagePath]);
      setError(metaError.message);
      setLoading(false);
      return;
    }

    router.refresh();
    setLoading(false);
    e.currentTarget.reset();
  }

  return (
    <Card>
      <CardTitle className="flex items-center gap-2">
        <Upload className="h-5 w-5 text-brand-600" />
        Upload document
      </CardTitle>
      <CardDescription className="mt-1">
        PDF, Word, Excel, or images up to 50MB. Stored securely per centre.
      </CardDescription>

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        {canPickCentre && centres && (
          <div className="space-y-1.5">
            <label htmlFor="centre" className="block text-sm font-medium text-slate-700">
              Centre
            </label>
            <select
              id="centre"
              required
              value={selectedCentre}
              onChange={(e) => setSelectedCentre(e.target.value)}
              className="input-field"
            >
              <option value="">Select centre…</option>
              {centres.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
          </div>
        )}

        <Input label="Title" name="title" required placeholder="e.g. Fire risk assessment 2026" />
        <Input label="Category" name="category" defaultValue="general" placeholder="policy, certificate, assessment…" />

        <div className="space-y-1.5">
          <label htmlFor="file" className="block text-sm font-medium text-slate-700">
            File
          </label>
          <input
            id="file"
            name="file"
            type="file"
            required
            accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.webp"
            className="input-field file:mr-4 file:rounded-lg file:border-0 file:bg-brand-50 file:px-4 file:py-2 file:text-sm file:font-medium file:text-brand-700"
          />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}
        <Button type="submit" disabled={loading}>
          {loading ? "Uploading…" : "Upload"}
        </Button>
      </form>
    </Card>
  );
}
