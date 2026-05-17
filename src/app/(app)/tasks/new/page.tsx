import { PageHeader } from "@/components/layout/page-header";
import { TaskCreateForm } from "@/components/tasks/task-create-form";
import { canCreateTasks, requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function NewTaskPage() {
  const profile = await requireProfile();
  if (!canCreateTasks(profile.role)) redirect("/tasks");

  const supabase = await createClient();
  let centresQuery = supabase
    .from("centres")
    .select("id, name, code")
    .eq("is_active", true)
    .order("name");
  let regionsQuery = supabase.from("regions").select("id, name, code").order("name");

  if (profile.role === "region_manager" && profile.region_id) {
    centresQuery = centresQuery.eq("region_id", profile.region_id);
    regionsQuery = regionsQuery.eq("id", profile.region_id);
  }

  const [{ data: centres }, { data: regions }] = await Promise.all([
    centresQuery,
    regionsQuery,
  ]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Create task"
        description="Assign an ad-hoc ask to a centre or an entire region."
      />
      <TaskCreateForm centres={centres ?? []} regions={regions ?? []} />
    </div>
  );
}
