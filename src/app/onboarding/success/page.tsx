import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CheckCircle2, Shield } from "lucide-react";
import Link from "next/link";

export default function OnboardingSuccessPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
      <Card className="max-w-md p-8 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        <h1 className="mt-4 text-2xl font-bold text-slate-900">Account created</h1>
        <p className="mt-2 text-slate-600">
          Your organisation workspace is ready. Sign in to import centres and set up your team.
        </p>
        <p className="mt-4 text-sm text-slate-500">
          You will receive monthly invoices by email. Payment is by bank transfer — no card on file.
        </p>
        <div className="mt-8">
          <Link href="/login">
            <Button className="w-full" size="lg">
              <Shield className="h-4 w-4" />
              Sign in to your dashboard
            </Button>
          </Link>
        </div>
      </Card>
    </main>
  );
}
