import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Shield, CheckSquare, AlertTriangle, FileText, Building2 } from "lucide-react";

const features = [
  { icon: CheckSquare, title: "Scheduled checks", desc: "Daily and weekly H&S checks at every centre" },
  { icon: AlertTriangle, title: "Concern tracking", desc: "Sites flag issues; regions and UK oversee resolution" },
  { icon: FileText, title: "Electronic folders", desc: "Policies and certificates stored securely online" },
  { icon: Building2, title: "105+ centres", desc: "Scales as your organisation grows across the UK" },
];

export default function HomePage() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-brand-600/10 via-transparent to-transparent" />

      <header className="relative mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600">
            <Shield className="h-5 w-5" />
          </div>
          <span className="font-bold">HS Compliance Hub</span>
        </div>
        <Link href="/login">
          <Button variant="secondary" size="sm">
            Sign in
          </Button>
        </Link>
      </header>

      <section className="relative mx-auto max-w-6xl px-6 pb-20 pt-16 text-center lg:pt-24">
        <p className="mb-4 inline-block rounded-full border border-brand-500/30 bg-brand-500/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-brand-300">
          UK Health &amp; Safety
        </p>
        <h1 className="mx-auto max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
          Compliance across every centre, region, and the UK.
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-400">
          Replace paper folders with online tracking, daily and weekly checks, and
          concern management — from site level to UK-wide oversight.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <Link href="/pricing">
            <Button size="lg">Get started</Button>
          </Link>
          <Link href="/login">
            <Button size="lg" variant="secondary">
              Sign in
            </Button>
          </Link>
        </div>
      </section>

      <section className="relative mx-auto grid max-w-6xl gap-4 px-6 pb-24 sm:grid-cols-2 lg:grid-cols-4">
        {features.map(({ icon: Icon, title, desc }) => (
          <div
            key={title}
            className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm transition-colors hover:bg-white/10"
          >
            <Icon className="mb-4 h-8 w-8 text-brand-400" />
            <h3 className="font-semibold">{title}</h3>
            <p className="mt-2 text-sm text-slate-400">{desc}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
