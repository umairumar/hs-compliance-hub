import { PageHeader } from "@/components/layout/page-header";
import { TaskCreateForm } from "@/components/tasks/task-create-form";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function NewTaskPage() {
  const profile = await requireProfile();
  if (profile.role !== "uk_admin") redirect("/tasks");

  const supabase = await createClient();
  const [{ data: centres }, { data: regions }] = await Promise.all([
    supabase.from("centres").select("id, name, code").eq("is_active", true).order("name"),
    supabase.from("regions").select("id, name, code").order("name"),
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
