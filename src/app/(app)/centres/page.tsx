import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Centre } from "@/lib/database.types";
import { Building2, Upload } from "lucide-react";
import Link from "next/link";

export default async function CentresPage({
  searchParams,
}: {
  searchParams: Promise<{ region?: string }>;
}) {
  const profile = await requireProfile();
  const supabase = await createClient();
  const { region: regionFilter } = await searchParams;

  let query = supabase
    .from("centres")
    .select("*, regions(name, code)")
    .eq("is_active", true)
    .order("name");

  if (profile.role === "region_manager" && profile.region_id) {
    query = query.eq("region_id", profile.region_id);
  } else if (profile.role === "site_manager" && profile.centre_id) {
    query = query.eq("id", profile.centre_id);
  } else if (regionFilter) {
    query = query.eq("region_id", regionFilter);
  }

  const { data: centres } = await query;
  const count = (centres ?? []).length;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Centres"
        description={`${count} centre${count === 1 ? "" : "s"} in your scope.`}
        action={
          profile.role === "uk_admin" ? (
            <Link href="/centres/import">
              <Button variant="secondary">
                <Upload className="h-4 w-4" />
                Import CSV
              </Button>
            </Link>
          ) : undefined
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(centres as Centre[] | null)?.map((centre) => (
          <Card key={centre.id} hover>
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-violet-500/10 text-violet-600">
                <Building2 className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <CardTitle className="truncate">{centre.name}</CardTitle>
                <CardDescription>
                  {centre.code}
                  {centre.regions &&
                    ` · ${(centre.regions as { name: string }).name}`}
                </CardDescription>
                {centre.city && (
                  <p className="mt-2 text-xs text-slate-400">
                    {centre.city}
                    {centre.postcode ? `, ${centre.postcode}` : ""}
                  </p>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
