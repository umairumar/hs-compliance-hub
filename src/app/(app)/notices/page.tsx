import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/layout/empty-state";
import { NoticeFeedbackForm } from "@/components/notices/notice-feedback-form";
import { NoticeStatusSelect } from "@/components/notices/notice-status-select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import {
  canCreateNotices,
  isReadOnlyRole,
  requireProfile,
} from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { UrgentNotice } from "@/lib/database.types";
import { formatDate } from "@/lib/utils";
import { Megaphone, Plus } from "lucide-react";
import Link from "next/link";

export default async function NoticesPage() {
  const profile = await requireProfile();
  const supabase = await createClient();
  const readOnly = isReadOnlyRole(profile.role);

  let query = supabase
    .from("urgent_notices")
    .select("*, centres(name, code)")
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
    if (ids.length) query = query.in("centre_id", ids);
  }

  const { data: notices } = await query;

  const canCreate = canCreateNotices(profile.role);
  const canManageStatus =
    !readOnly &&
    (profile.role === "uk_admin" || profile.role === "region_manager");
  const isSite = profile.role === "site_manager";

  return (
    <div className="space-y-8">
      <PageHeader
        title="Urgent notices"
        description="Enforcement-style improvement notices requiring action and feedback from centres."
        action={
          canCreate ? (
            <Link href="/notices/new">
              <Button>
                <Plus className="h-4 w-4" />
                Issue notice
              </Button>
            </Link>
          ) : undefined
        }
      />

      {(notices ?? []).length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="No urgent notices"
          description="Improvement notices from UK or regional management will appear here prominently."
        />
      ) : (
        <ul className="space-y-4">
          {(notices as UrgentNotice[]).map((n) => {
            const centre = n.centres as { name?: string; code?: string } | undefined;
            const needsFeedback =
              isSite &&
              n.feedback_required &&
              !n.feedback_text &&
              n.status !== "closed";

            return (
              <li key={n.id}>
                <Card className="border-l-4 border-l-red-500 p-5 shadow-md shadow-red-500/5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge className="bg-red-600 text-white">Urgent</Badge>
                        <CardTitle>{n.title}</CardTitle>
                      </div>
                      <CardDescription className="mt-2 whitespace-pre-wrap">
                        {n.description}
                      </CardDescription>
                      <p className="mt-3 text-xs font-medium text-slate-500">
                        {centre?.name ?? "Centre"} ({centre?.code}) · Due{" "}
                        {formatDate(n.due_date)} · Issued {formatDate(n.created_at)}
                      </p>
                      {n.feedback_text && (
                        <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
                          <span className="font-medium">Site feedback:</span> {n.feedback_text}
                        </p>
                      )}
                    </div>
                    <NoticeStatusSelect
                      noticeId={n.id}
                      current={n.status}
                      canEdit={canManageStatus}
                    />
                  </div>
                  {needsFeedback && <NoticeFeedbackForm noticeId={n.id} />}
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
