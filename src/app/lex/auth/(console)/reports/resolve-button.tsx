"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function ResolveReportButton({ reportId }: { reportId: string }) {
  const router = useRouter();

  async function updateStatus(
    status: "action_taken" | "dismissed" | "reviewed"
  ) {
    const res = await fetch(`/api/admin/reports/${reportId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      console.error("[reports] moderation update failed", await res.text());
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" variant="outline" onClick={() => updateStatus("action_taken")}>
        Action taken
      </Button>
      <Button size="sm" variant="ghost" onClick={() => updateStatus("dismissed")}>
        Dismiss
      </Button>
      <Button size="sm" variant="ghost" onClick={() => updateStatus("reviewed")}>
        Mark reviewed
      </Button>
    </div>
  );
}
