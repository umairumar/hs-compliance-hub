import { ImportCentresForm } from "./import-form";
import { PageHeader } from "@/components/layout/page-header";
import { requireProfile } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function ImportCentresPage() {
  const profile = await requireProfile();
  if (profile.role !== "uk_admin") redirect("/centres");

  return (
    <div className="space-y-8">
      <PageHeader
        title="Import centres"
        description="Bulk upload centres from CSV. Existing centre codes are updated; new codes are inserted."
      />
      <ImportCentresForm />
    </div>
  );
}
