"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  Building2,
  CheckSquare,
  ClipboardList,
  FileBarChart,
  FileText,
  LayoutDashboard,
  ListTodo,
  Map,
  Megaphone,
  Shield,
  Upload,
  CalendarClock,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/lib/database.types";

const baseNav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/checks", label: "Checks", icon: CheckSquare },
  { href: "/notices", label: "Urgent notices", icon: Megaphone },
  { href: "/concerns", label: "Concerns", icon: AlertTriangle },
  { href: "/tasks", label: "Tasks", icon: ListTodo },
  { href: "/documents", label: "Documents", icon: FileText },
];

const roleNav: Record<UserRole, { href: string; label: string; icon: typeof Map }[]> = {
  uk_admin: [
    { href: "/reports", label: "Reports", icon: FileBarChart },
    { href: "/regions", label: "Regions", icon: Map },
    { href: "/centres", label: "All centres", icon: Building2 },
    { href: "/centres/import", label: "Import centres", icon: Upload },
    { href: "/admin/users", label: "Users", icon: Users },
    { href: "/admin/users/import", label: "Import users", icon: Upload },
    { href: "/admin/checks", label: "Schedule checks", icon: CalendarClock },
    { href: "/templates", label: "Check templates", icon: ClipboardList },
  ],
  region_manager: [
    { href: "/regions", label: "My region", icon: Map },
    { href: "/centres", label: "Centres", icon: Building2 },
    { href: "/tasks/new", label: "Assign task", icon: ListTodo },
    { href: "/notices/new", label: "Issue notice", icon: Megaphone },
  ],
  site_manager: [{ href: "/centres", label: "My centre", icon: Building2 }],
  trustee: [
    { href: "/reports", label: "Reports", icon: FileBarChart },
    { href: "/regions", label: "Regions", icon: Map },
    { href: "/centres", label: "All centres", icon: Building2 },
  ],
  platform_admin: [],
};

const roleLabels: Record<UserRole, string> = {
  uk_admin: "UK Admin",
  region_manager: "Regional",
  site_manager: "Site",
  trustee: "Trustee",
  platform_admin: "Platform",
};

export function Sidebar({ role }: { role: UserRole }) {
  const pathname = usePathname();
  const adminItems = roleNav[role];

  return (
    <aside className="flex w-[var(--sidebar-width)] shrink-0 flex-col border-r border-slate-800/50 bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 text-white">
      <div className="border-b border-white/10 px-5 py-6">
        <Link href="/dashboard" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 shadow-lg shadow-brand-600/30">
            <Shield className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-sm font-bold leading-tight tracking-tight">HS Compliance</p>
            <p className="text-[11px] font-medium uppercase tracking-widest text-slate-400">
              UK · Health &amp; Safety
            </p>
          </div>
        </Link>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        <div>
          <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
            Main
          </p>
          <ul className="space-y-0.5">
            {baseNav.map(({ href, label, icon: Icon }) => (
              <NavItem key={href} href={href} label={label} icon={Icon} active={isActive(pathname, href)} />
            ))}
          </ul>
        </div>

        {adminItems.length > 0 && (
          <div>
            <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
              {role === "trustee" ? "Governance" : "Administration"}
            </p>
            <ul className="space-y-0.5">
              {adminItems.map(({ href, label, icon: Icon }) => (
                <NavItem key={href} href={href} label={label} icon={Icon} active={isActive(pathname, href)} />
              ))}
            </ul>
          </div>
        )}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="rounded-xl bg-white/5 px-3 py-2.5">
          <p className="text-[10px] font-medium uppercase tracking-wider text-slate-500">Access level</p>
          <p className="mt-0.5 text-sm font-semibold text-white">{roleLabels[role]}</p>
        </div>
      </div>
    </aside>
  );
}

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavItem({
  href,
  label,
  icon: Icon,
  active,
}: {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  active: boolean;
}) {
  return (
    <li>
      <Link
        href={href}
        className={cn(
          "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
          active
            ? "bg-brand-600 text-white shadow-md shadow-brand-900/40"
            : "text-slate-400 hover:bg-white/5 hover:text-white",
        )}
      >
        <Icon
          className={cn(
            "h-[18px] w-[18px] shrink-0",
            active ? "text-white" : "text-slate-500 group-hover:text-slate-300",
          )}
        />
        {label}
      </Link>
    </li>
  );
}
