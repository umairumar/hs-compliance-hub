import { DocumentDownloadLink } from "@/components/documents/document-download-link";
import { DocumentUploadForm } from "@/components/documents/upload-form";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/layout/empty-state";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Document } from "@/lib/database.types";
import { formatDate } from "@/lib/utils";
import { FileText } from "lucide-react";

export default async function DocumentsPage() {
  const profile = await requireProfile();
  const supabase = await createClient();

  let query = supabase
    .from("documents")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  if (profile.role === "site_manager" && profile.centre_id) {
    query = query.eq("centre_id", profile.centre_id);
  } else if (profile.role === "region_manager" && profile.region_id) {
    const { data: centres } = await supabase
      .from("centres")
      .select("id")
      .eq("region_id", profile.region_id);
    const ids = centres?.map((c) => c.id) ?? [];
    if (ids.length) query = query.in("centre_id", ids);
    else query = query.eq("centre_id", "00000000-0000-0000-0000-000000000000");
  }

  const { data: documents } = await query;

  let centres: { id: string; name: string; code: string }[] | undefined;
  if (profile.role === "uk_admin") {
    const { data } = await supabase
      .from("centres")
      .select("id, name, code")
      .eq("is_active", true)
      .order("name");
    centres = data ?? [];
  }

  const canUpload =
    profile.role === "uk_admin" ||
    (profile.role === "site_manager" && Boolean(profile.centre_id));

  return (
    <div className="space-y-8">
      <PageHeader
        title="Electronic folder"
        description="Policies, risk assessments, and certificates — replacing paper H&S folders at each centre."
      />

      {canUpload && (
        <DocumentUploadForm
          centreId={profile.centre_id}
          canPickCentre={profile.role === "uk_admin"}
          centres={centres}
        />
      )}

      {(documents ?? []).length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No documents yet"
          description="Upload your first file using the form above."
        />
      ) : (
        <ul className="space-y-3">
          {(documents as Document[]).map((doc) => (
            <li key={doc.id}>
              <Card hover className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100">
                    <FileText className="h-5 w-5 text-slate-500" />
                  </div>
                  <div>
                    <CardTitle>{doc.title}</CardTitle>
                    <CardDescription>
                      {doc.category} · {formatDate(doc.created_at)}
                    </CardDescription>
                  </div>
                </div>
                <DocumentDownloadLink storagePath={doc.storage_path} fileName={doc.file_name} />
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
