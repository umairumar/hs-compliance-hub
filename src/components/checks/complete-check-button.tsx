"use client";

import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check } from "lucide-react";

export function CompleteCheckButton({ instanceId }: { instanceId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function complete() {
    setLoading(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    await supabase
      .from("check_instances")
      .update({
        status: "completed",
        completed_at: new Date().toISOString(),
        completed_by: user?.id ?? null,
      })
      .eq("id", instanceId);

    setLoading(false);
    router.refresh();
  }

  return (
    <Button type="button" onClick={complete} disabled={loading} size="sm">
      <Check className="h-4 w-4" />
      {loading ? "Saving…" : "Complete"}
    </Button>
  );
}
