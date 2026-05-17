import { ConcernStatusSelect } from "@/components/concerns/concern-status-select";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/layout/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { requireProfile } from "@/lib/auth";
import { statusColour } from "@/lib/compliance";
import { createClient } from "@/lib/supabase/server";
import type { Concern } from "@/lib/database.types";
import { formatDate } from "@/lib/utils";
import { AlertTriangle, Plus } from "lucide-react";
import Link from "next/link";

export default async function ConcernsPage() {
  const profile = await requireProfile();
  const supabase = await createClient();

  let query = supabase
    .from("concerns")
    .select("*, centres(name)")
    .order("created_at", { ascending: false })
    .limit(100);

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

  const { data: concerns } = await query;
  const canManageStatus = profile.role === "uk_admin" || profile.role === "region_manager";

  return (
    <div className="space-y-8">
      <PageHeader
        title="Concerns"
        description="Issues raised by centres for review at site, region, or UK level."
        action={
          profile.role === "site_manager" && profile.centre_id ? (
            <Link href="/concerns/new">
              <Button>
                <Plus className="h-4 w-4" />
                Raise concern
              </Button>
            </Link>
          ) : undefined
        }
      />

      {(concerns ?? []).length === 0 ? (
        <EmptyState
          icon={AlertTriangle}
          title="No concerns recorded"
          description="When a centre raises a health & safety concern, it will appear here for review."
          action={
            profile.role === "site_manager" && profile.centre_id ? (
              <Link href="/concerns/new">
                <Button>Raise concern</Button>
              </Link>
            ) : undefined
          }
        />
      ) : (
        <ul className="space-y-3">
          {(concerns as Concern[]).map((c) => (
            <li key={c.id}>
              <Card hover className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <CardTitle>{c.title}</CardTitle>
                  <CardDescription>
                    {(c.centres as { name?: string })?.name} · {formatDate(c.created_at)}
                  </CardDescription>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600 line-clamp-3">
                    {c.description}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <Badge className={statusColour(c.priority)}>{c.priority}</Badge>
                  {canManageStatus ? (
                    <ConcernStatusSelect concernId={c.id} current={c.status} />
                  ) : (
                    <Badge className={statusColour(c.status)}>{c.status}</Badge>
                  )}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
