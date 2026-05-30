"use client";

import { createClient } from "@/lib/supabase/client";
import type { Profile, UserRole } from "@/lib/database.types";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";

function roleLabel(role: UserRole): string {
  const labels: Record<UserRole, string> = {
    uk_admin: "UK Administrator",
    region_manager: "Regional Manager",
    site_manager: "Site Manager",
    trustee: "Trustee (read-only)",
    platform_admin: "Platform Administrator",
  };
  return labels[role];
}

function initials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function Header({ profile }: { profile: Profile }) {
  const router = useRouter();

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/80 px-6 backdrop-blur-md">
      <p className="hidden text-sm text-slate-500 sm:block">
        Health &amp; safety compliance across your organisation
      </p>
      <div className="ml-auto flex items-center gap-3">
        <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 py-1.5 pl-1.5 pr-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-xs font-bold text-white">
            {initials(profile.full_name)}
          </div>
          <div className="text-left">
            <p className="text-sm font-semibold leading-tight text-slate-900">{profile.full_name}</p>
            <p className="text-xs text-slate-500">{roleLabel(profile.role)}</p>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={signOut} className="text-slate-600">
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">Sign out</span>
        </Button>
      </div>
    </header>
  );
}
