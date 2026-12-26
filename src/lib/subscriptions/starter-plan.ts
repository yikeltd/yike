import type { SupabaseClient } from "@supabase/supabase-js";
import type { Profile } from "@/types/database";
import { GROWTH_PHASE_FREE_LISTING_CAP } from "@/lib/monetization/capacity";
import {
  getMarketplaceMonetizationPolicy,
  type MarketplaceMonetizationPolicyRow,
} from "@/lib/monetization/phase-service";
import { phaseFreeListingCap } from "@/lib/monetization/capacity";

export const STARTER_PLAN_CODE = "free" as const;

export type StarterPlanInfo = {
  isStarter: boolean;
  listingLimit: number;
  startedAt: string | null;
};

export function isOnStarterPlan(
  profile: Pick<Profile, "subscription_plan_code"> | null | undefined
): boolean {
  const code = profile?.subscription_plan_code;
  return !code || code === STARTER_PLAN_CODE;
}

export type StarterPlanProfile = Partial<
  Pick<Profile, "subscription_plan_code" | "starter_plan_started_at" | "created_at">
>;

export function resolveStarterPlanInfo(
  profile: StarterPlanProfile | null,
  policy?: Pick<MarketplaceMonetizationPolicyRow, "phase">
): StarterPlanInfo {
  if (!profile || !isOnStarterPlan(profile)) {
    return { isStarter: false, listingLimit: 0, startedAt: null };
  }

  const startedAt = profile.starter_plan_started_at ?? profile.created_at ?? null;
  if (!policy?.phase) {
    throw new Error("resolveStarterPlanInfo requires marketplace policy phase");
  }
  const phase = policy.phase;

  return {
    isStarter: true,
    listingLimit: phaseFreeListingCap(phase),
    startedAt,
  };
}

export function getStarterListingLimitForProfile(
  profile: StarterPlanProfile | null,
  policy?: Pick<MarketplaceMonetizationPolicyRow, "phase">
): number {
  return resolveStarterPlanInfo(profile, policy).listingLimit;
}

/** @deprecated Starter month decay removed — marketplace phase controls free capacity. */
export const STARTER_MONTHLY_LIMITS = [GROWTH_PHASE_FREE_LISTING_CAP] as const;

export async function getStarterPlanAdminMetrics(admin: SupabaseClient): Promise<{
  starterAccounts: number;
  starterAtCap: number;
  paidUpgrades30d: number;
}> {
  const d30 = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const { reconcileMarketplaceMonetizationPhase } = await import(
    "@/lib/monetization/reconcile"
  );
  await reconcileMarketplaceMonetizationPhase(admin).catch((err) => {
    console.warn("[starter-plan-metrics] monetization reconcile skipped:", err);
  });
  const policy = await getMarketplaceMonetizationPolicy(admin);
  const freeCap = phaseFreeListingCap(policy.phase);

  const { data: paidPlans } = await admin
    .from("subscription_plans")
    .select("id")
    .neq("plan_code", "free");

  const paidPlanIds = (paidPlans ?? []).map((row) => row.id as string);

  const [{ data: starters }, paidUpgradesResult] = await Promise.all([
    admin
      .from("profiles")
      .select("id, starter_plan_started_at, created_at, subscription_plan_code")
      .or("subscription_plan_code.is.null,subscription_plan_code.eq.free")
      .in("role", ["agent", "agent_unverified", "agent_verified"]),
    paidPlanIds.length > 0
      ? admin
          .from("user_subscriptions")
          .select("id", { count: "exact", head: true })
          .in("plan_id", paidPlanIds)
          .gte("created_at", d30)
      : Promise.resolve({ count: 0 }),
  ]);

  const paidUpgrades30d = paidUpgradesResult.count ?? 0;

  const starterRows = starters ?? [];
  let starterAtCap = 0;

  const starterIds = starterRows.map((row) => row.id as string);
  const activeCounts = new Map<string, number>();

  if (starterIds.length > 0) {
    const nowIso = new Date().toISOString();
    const { data: listings } = await admin
      .from("properties")
      .select("agent_id")
      .in("agent_id", starterIds)
      .in("status", ["pending", "approved", "flagged"])
      .or(`expires_at.is.null,expires_at.gt.${nowIso}`);

    for (const row of listings ?? []) {
      const id = row.agent_id as string;
      activeCounts.set(id, (activeCounts.get(id) ?? 0) + 1);
    }
  }

  for (const row of starterRows) {
    const active = activeCounts.get(row.id as string) ?? 0;
    if (active >= freeCap) starterAtCap += 1;
  }

  return {
    starterAccounts: starterRows.length,
    starterAtCap,
    paidUpgrades30d,
  };
}