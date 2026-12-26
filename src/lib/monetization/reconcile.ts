import type { SupabaseClient } from "@supabase/supabase-js";
import { requireMarketplaceMonetizationPolicy } from "@/lib/monetization/policy-access";

export type MonetizationReconcileResult = {
  activated: boolean;
  phase: "growth" | "monetized";
};

/**
 * Idempotent phase activation (DB-side). Safe for cron and subscription hooks.
 * Requires migration `yike_marketplace_monetization_reconcile` RPC.
 */
export async function reconcileMarketplaceMonetizationPhase(
  admin: SupabaseClient
): Promise<MonetizationReconcileResult> {
  const before = await requireMarketplaceMonetizationPolicy(admin);

  const { error } = await admin.rpc("yike_marketplace_monetization_reconcile");
  if (error) {
    throw new Error(error.message);
  }

  const after = await requireMarketplaceMonetizationPolicy(admin);
  return {
    activated: before.phase === "growth" && after.phase === "monetized",
    phase: after.phase,
  };
}