"use client";

import { deleteCheckTemplate } from "@/app/(app)/templates/actions";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function TemplateDeleteButton({ templateId }: { templateId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    if (!window.confirm("Deactivate this template? Existing check history is kept.")) return;
    setLoading(true);
    const res = await deleteCheckTemplate(templateId);
    setLoading(false);
    if (!res.ok) alert(res.error ?? "Failed");
    else router.refresh();
  }

  return (
    <Button type="button" variant="secondary" size="sm" disabled={loading} onClick={handleClick}>
      Deactivate
    </Button>
  );
}
