import { ImportUsersForm } from "./import-form";
import { PageHeader } from "@/components/layout/page-header";
import { requireRole } from "@/lib/auth";
import { hasAdminClient } from "@/lib/supabase/admin";
import { Card } from "@/components/ui/card";
import Link from "next/link";

export default async function ImportUsersPage() {
  await requireRole("uk_admin");

  return (
    <div className="space-y-8">
      <PageHeader
        title="Bulk import users"
        description="Create site manager logins for many centres at once from CSV. Centres must already exist."
        action={
          <Link
            href="/admin/users"
            className="text-sm font-medium text-brand-600 hover:text-brand-700"
          >
            ← User list
          </Link>
        }
      />

      {!hasAdminClient() && (
        <Card className="border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Set <code className="rounded bg-amber-100 px-1">SUPABASE_SERVICE_ROLE_KEY</code> in your
          environment to enable bulk import.
        </Card>
      )}

      <ImportUsersForm />
    </div>
  );
}
