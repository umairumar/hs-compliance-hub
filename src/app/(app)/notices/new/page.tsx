import { NoticeCreateForm } from "@/components/notices/notice-create-form";
import { PageHeader } from "@/components/layout/page-header";
import { canCreateNotices, requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function NewNoticePage() {
  const profile = await requireProfile();
  if (!canCreateNotices(profile.role)) redirect("/notices");

  const supabase = await createClient();
  let centresQuery = supabase
    .from("centres")
    .select("id, name, code")
    .eq("is_active", true)
    .order("name");

  if (profile.role === "region_manager" && profile.region_id) {
    centresQuery = centresQuery.eq("region_id", profile.region_id);
  }

  const { data: centres } = await centresQuery;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Issue urgent notice"
        description="Formal improvement notice — e.g. hygiene, pest control, safety actions with required centre feedback."
      />
      <NoticeCreateForm centres={centres ?? []} />
    </div>
  );
}
