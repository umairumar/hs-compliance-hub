import { UserAdminPanel } from "@/components/admin/user-admin-panel";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/auth";
import { hasAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Upload } from "lucide-react";
import { listUsersForAdmin } from "./actions";

export default async function AdminUsersPage() {
  await requireRole("uk_admin");

  const supabase = await createClient();
  const [{ data: regions }, { data: centres }, usersResult] = await Promise.all([
    supabase.from("regions").select("id, name, code").order("name"),
    supabase.from("centres").select("id, name, code, region_id").eq("is_active", true).order("name"),
    listUsersForAdmin(),
  ]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="User management"
        description="Create UK, regional, site, and trustee accounts. Reset passwords, update emails, and deactivate users."
        action={
          <Link href="/admin/users/import">
            <Button variant="secondary">
              <Upload className="h-4 w-4" />
              Bulk import CSV
            </Button>
          </Link>
        }
      />
      <UserAdminPanel
        users={usersResult.ok ? usersResult.users : []}
        regions={regions ?? []}
        centres={centres ?? []}
        adminConfigured={hasAdminClient()}
      />
    </div>
  );
}
