import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { CheckTemplate } from "@/lib/database.types";
import { redirect } from "next/navigation";

export default async function TemplatesPage() {
  const profile = await requireProfile();

  if (profile.role !== "uk_admin") {
    redirect("/dashboard");
  }

  const supabase = await createClient();
  const { data: templates } = await supabase
    .from("check_templates")
    .select("*")
    .order("sort_order");

  return (
    <div className="space-y-8">
      <PageHeader
        title="Check templates"
        description="Define daily and weekly checks aligned to UK H&S standards. Use Schedule checks to generate instances for all centres."
      />

      <ul className="space-y-3">
        {(templates as CheckTemplate[] | null)?.map((t) => (
          <li key={t.id}>
            <Card hover className="flex items-start justify-between gap-4">
              <div>
                <CardTitle>{t.title}</CardTitle>
                {t.description && <CardDescription>{t.description}</CardDescription>}
                {t.uk_standard_ref && (
                  <p className="mt-2 inline-block rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                    {t.uk_standard_ref}
                  </p>
                )}
              </div>
              <Badge className="bg-brand-50 text-brand-700 ring-1 ring-brand-600/20">
                {t.frequency}
              </Badge>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
