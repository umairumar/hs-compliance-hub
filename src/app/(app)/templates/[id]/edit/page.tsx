import { TemplateForm } from "@/components/templates/template-form";
import { PageHeader } from "@/components/layout/page-header";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { CheckTemplate } from "@/lib/database.types";
import { notFound } from "next/navigation";

export default async function EditTemplatePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole("uk_admin");
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("check_templates").select("*").eq("id", id).maybeSingle();

  if (!data) notFound();

  return (
    <div className="space-y-8">
      <PageHeader title="Edit check template" description="Update title, frequency, or deactivate." />
      <TemplateForm template={data as CheckTemplate} />
    </div>
  );
}
