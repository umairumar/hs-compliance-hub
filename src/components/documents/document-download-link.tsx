"use client";

import { getDocumentDownloadUrl } from "@/app/(app)/documents/actions";
import { Download } from "lucide-react";
import { useState } from "react";

export function DocumentDownloadLink({
  storagePath,
  fileName,
}: {
  storagePath: string;
  fileName: string;
}) {
  const [loading, setLoading] = useState(false);

  async function download() {
    setLoading(true);
    const res = await getDocumentDownloadUrl(storagePath);
    setLoading(false);
    if (res.ok && res.url) {
      window.open(res.url, "_blank", "noopener,noreferrer");
    } else {
      alert(res.ok ? "Could not get download link." : res.error);
    }
  }

  return (
    <button
      type="button"
      onClick={download}
      disabled={loading}
      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
    >
      <Download className="h-3.5 w-3.5" />
      {loading ? "…" : fileName}
    </button>
  );
}
