import { requirePlatformAdmin } from "@/lib/auth";
import Link from "next/link";
import {
  Building2,
  CreditCard,
  LayoutDashboard,
  Mail,
  Shield,
  Tag,
} from "lucide-react";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/platform", label: "Overview", icon: LayoutDashboard },
  { href: "/platform/organizations", label: "Customers", icon: Building2 },
  { href: "/platform/billing", label: "Billing", icon: CreditCard },
  { href: "/platform/coupons", label: "Coupons", icon: Tag },
  { href: "/platform/marketing", label: "Email marketing", icon: Mail },
];

export default async function PlatformLayout({ children }: { children: React.ReactNode }) {
  await requirePlatformAdmin();

  return (
    <div className="flex min-h-screen bg-slate-100">
      <aside className="w-56 shrink-0 border-r border-slate-200 bg-slate-900 text-white">
        <div className="flex items-center gap-2 border-b border-white/10 px-4 py-5">
          <Shield className="h-6 w-6 text-brand-400" />
          <span className="text-sm font-bold">Platform Admin</span>
        </div>
        <nav className="space-y-0.5 p-3">
          {nav.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/10 hover:text-white",
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          ))}
        </nav>
        <div className="border-t border-white/10 p-3">
          <Link href="/dashboard" className="text-xs text-slate-400 hover:text-white">
            ← Compliance app
          </Link>
        </div>
      </aside>
      <main className="flex-1 overflow-auto p-8">{children}</main>
    </div>
  );
}
