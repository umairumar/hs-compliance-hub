import { CheckList } from "@/components/checks/check-list";
import { PageHeader } from "@/components/layout/page-header";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { CheckInstance } from "@/lib/database.types";
import { format } from "date-fns";

export default async function ChecksPage() {
  const profile = await requireProfile();
  const supabase = await createClient();
  const today = format(new Date(), "yyyy-MM-dd");

  let query = supabase
    .from("check_instances")
    .select("*, check_templates(*), centres(name)")
    .lte("due_date", today)
    .order("due_date", { ascending: false })
    .limit(50);

  if (profile.role === "site_manager" && profile.centre_id) {
    query = query.eq("centre_id", profile.centre_id);
  } else if (profile.role === "region_manager" && profile.region_id) {
    const { data: centres } = await supabase
      .from("centres")
      .select("id")
      .eq("region_id", profile.region_id);
    const ids = centres?.map((c) => c.id) ?? [];
    if (ids.length) query = query.in("centre_id", ids);
  }

  const { data: instances } = await query;
  const canComplete =
    profile.role === "site_manager" && Boolean(profile.centre_id);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Checks"
        description="Daily and weekly health & safety checks. Site managers can mark items complete on site."
      />
      <CheckList
        instances={(instances ?? []) as CheckInstance[]}
        canComplete={canComplete}
      />
    </div>
  );
}
