import { RaiseConcernForm } from "@/components/concerns/raise-concern-form";
import { PageHeader } from "@/components/layout/page-header";
import { requireProfile } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function NewConcernPage() {
  const profile = await requireProfile();

  if (profile.role !== "site_manager" || !profile.centre_id) {
    redirect("/concerns");
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Raise a concern"
        description="Flag a health & safety issue at your centre. Regional and UK managers can review and update status."
      />
      <RaiseConcernForm centreId={profile.centre_id} />
    </div>
  );
}
