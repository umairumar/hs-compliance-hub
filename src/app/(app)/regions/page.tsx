import { PageHeader } from "@/components/layout/page-header";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Region } from "@/lib/database.types";
import Link from "next/link";
import { ArrowRight, Map } from "lucide-react";

export default async function RegionsPage() {
  const profile = await requireProfile();
  const supabase = await createClient();

  let query = supabase.from("regions").select("*").order("name");

  if (profile.role === "region_manager" && profile.region_id) {
    query = query.eq("id", profile.region_id);
  }

  const { data: regions } = await query;

  const { data: centreCounts } = await supabase
    .from("centres")
    .select("region_id")
    .eq("is_active", true);

  const countByRegion = (centreCounts ?? []).reduce<Record<string, number>>(
    (acc, c) => {
      acc[c.region_id] = (acc[c.region_id] ?? 0) + 1;
      return acc;
    },
    {},
  );

  return (
    <div className="space-y-8">
      <PageHeader
        title="Regions"
        description="UK regional breakdown for rollup reporting and manager assignment."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(regions as Region[] | null)?.map((region) => (
          <Link key={region.id} href={`/centres?region=${region.id}`} className="group block">
            <Card hover className="h-full">
              <div className="flex items-start justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600">
                  <Map className="h-5 w-5" />
                </div>
                <ArrowRight className="h-5 w-5 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600" />
              </div>
              <CardTitle className="mt-4">{region.name}</CardTitle>
              <CardDescription>
                {region.code} · {countByRegion[region.id] ?? 0} active centres
              </CardDescription>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
