import { PageHeader } from "@/components/layout/page-header";
import { TemplateDeleteButton } from "@/components/templates/template-delete-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { CheckTemplate } from "@/lib/database.types";
import Link from "next/link";
import { Plus } from "lucide-react";

export default async function TemplatesPage() {
  await requireRole("uk_admin");

  const supabase = await createClient();
  const { data: templates } = await supabase
    .from("check_templates")
    .select("*")
    .order("sort_order");

  return (
    <div className="space-y-8">
      <PageHeader
        title="Check templates"
        description="Manage daily, weekly, and monthly checks. Use Schedule checks to generate instances for all centres."
        action={
          <Link href="/templates/new">
            <Button>
              <Plus className="h-4 w-4" />
              Add template
            </Button>
          </Link>
        }
      />

      <ul className="space-y-3">
        {(templates as CheckTemplate[] | null)?.map((t) => (
          <li key={t.id}>
            <Card hover className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <CardTitle>
                  {t.title}
                  {!t.is_active && (
                    <span className="ml-2 text-sm font-normal text-slate-400">(inactive)</span>
                  )}
                </CardTitle>
                {t.description && <CardDescription>{t.description}</CardDescription>}
                {t.uk_standard_ref && (
                  <p className="mt-2 inline-block rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                    {t.uk_standard_ref}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 flex-col items-end gap-2">
                <Badge className="bg-brand-50 text-brand-700 ring-1 ring-brand-600/20">
                  {t.frequency}
                </Badge>
                <div className="flex gap-2">
                  <Link href={`/templates/${t.id}/edit`}>
                    <Button variant="secondary" size="sm">
                      Edit
                    </Button>
                  </Link>
                  {t.is_active && <TemplateDeleteButton templateId={t.id} />}
                </div>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
