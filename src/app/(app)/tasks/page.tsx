import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/layout/empty-state";
import { TaskStatusSelect } from "@/components/tasks/task-status-select";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { canCreateTasks, isReadOnlyRole, requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Task } from "@/lib/database.types";
import { formatDate } from "@/lib/utils";
import { ListTodo, Plus } from "lucide-react";
import Link from "next/link";

export default async function TasksPage() {
  const profile = await requireProfile();
  const supabase = await createClient();

  let query = supabase
    .from("tasks")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  if (profile.role === "site_manager" && profile.centre_id) {
    query = query.eq("centre_id", profile.centre_id);
  } else if (profile.role === "region_manager" && profile.region_id) {
    const { data: centres } = await supabase
      .from("centres")
      .select("id")
      .eq("region_id", profile.region_id);
    const ids = centres?.map((c) => c.id) ?? [];
    if (ids.length) {
      query = query.or(
        `region_id.eq.${profile.region_id},centre_id.in.(${ids.join(",")})`,
      );
    } else {
      query = query.eq("region_id", profile.region_id);
    }
  }

  const { data: tasks } = await query;

  const canCreate = canCreateTasks(profile.role);
  const canEditStatus =
    !isReadOnlyRole(profile.role) &&
    (profile.role === "uk_admin" ||
      profile.role === "region_manager" ||
      profile.role === "site_manager");

  return (
    <div className="space-y-8">
      <PageHeader
        title="Tasks"
        description="Ad-hoc asks from UK or regional management. Update status as work progresses."
        action={
          canCreate ? (
            <Link href="/tasks/new">
              <Button>
                <Plus className="h-4 w-4" />
                New task
              </Button>
            </Link>
          ) : undefined
        }
      />

      {(tasks ?? []).length === 0 ? (
        <EmptyState
          icon={ListTodo}
          title="No tasks yet"
          description="Management tasks assigned to your region or centre will show up here."
        />
      ) : (
        <ul className="space-y-3">
          {(tasks as Task[]).map((t) => (
            <li key={t.id}>
              <Card hover className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle>{t.title}</CardTitle>
                  {t.description && <CardDescription>{t.description}</CardDescription>}
                  <p className="mt-2 text-xs font-medium text-slate-400">
                    Due {formatDate(t.due_date)}
                  </p>
                </div>
                <TaskStatusSelect taskId={t.id} current={t.status} canEdit={canEditStatus} />
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
