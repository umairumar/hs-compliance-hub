import { TemplateForm } from "@/components/templates/template-form";
import { PageHeader } from "@/components/layout/page-header";
import { requireRole } from "@/lib/auth";

export default async function NewTemplatePage() {
  await requireRole("uk_admin");

  return (
    <div className="space-y-8">
      <PageHeader title="New check template" description="Add a daily, weekly, or monthly check for all centres." />
      <TemplateForm />
    </div>
  );
}
