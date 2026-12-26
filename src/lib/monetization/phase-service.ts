import type { SupabaseClient } from "@supabase/supabase-js";
import {
  type MarketplaceMonetizationPhase,
  type MonetizationActivationEvidence,
  type MonetizationActivationTrigger,
} from "@/lib/monetization/constants";
import { countAsActiveListing } from "@/lib/agent-tiers";
import { requireMarketplaceMonetizationPolicy } from "@/lib/monetization/policy-access";

export type MarketplaceMonetizationPolicyRow = {
  id: number;
  phase: MarketplaceMonetizationPhase;
  growth_free_listing_cap: number;
  monetized_free_listing_cap: number;
  threshold_paid_sellers: number;
  threshold_active_listings: number;
  activated_at: string | null;
  activation_trigger: MonetizationActivationTrigger | null;
  activation_evidence: MonetizationActivationEvidence | null;
  updated_at: string;
};

export type MarketplaceMonetizationMetrics = {
  activeListings: number;
  distinctPaidSellersWithActiveListings: number;
  thresholdPaidSellers: number;
  thresholdActiveListings: number;
  phase: MarketplaceMonetizationPhase;
};

export async function getMarketplaceMonetizationPolicy(
  admin: SupabaseClient
): Promise<MarketplaceMonetizationPolicyRow> {
  return requireMarketplaceMonetizationPolicy(admin);
}

export async function computeMarketplaceMonetizationMetrics(
  admin: SupabaseClient,
  policy?: MarketplaceMonetizationPolicyRow
): Promise<MarketplaceMonetizationMetrics> {
  const pol = policy ?? (await getMarketplaceMonetizationPolicy(admin));
  const nowIso = new Date().toISOString();

  const [{ count: activeListings }, { data: paidSubs }] = await Promise.all([
    admin
      .from("properties")
      .select("id", { count: "exact", head: true })
      .in("status", ["pending", "approved", "flagged"])
      .or(`expires_at.is.null,expires_at.gt.${nowIso}`),
    admin
      .from("user_subscriptions")
      .select("user_id, plan:subscription_plans(plan_code)")
      .eq("status", "active")
      .or(`expires_at.is.null,expires_at.gt.${nowIso}`),
  ]);

  const paidSellerIds = new Set<string>();
  for (const row of paidSubs ?? []) {
    const plan = (row as { plan?: { plan_code?: string } }).plan;
    if (!plan?.plan_code || plan.plan_code === "free") continue;
    paidSellerIds.add((row as { user_id: string }).user_id);
  }

  let distinctPaidSellersWithActiveListings = 0;
  if (paidSellerIds.size > 0) {
    const { data: listingAgents } = await admin
      .from("properties")
      .select("agent_id")
      .in("agent_id", [...paidSellerIds])
      .in("status", ["pending", "approved", "flagged"])
      .or(`expires_at.is.null,expires_at.gt.${nowIso}`);

    const withListings = new Set(
      (listingAgents ?? []).map((r) => r.agent_id as string)
    );
    distinctPaidSellersWithActiveListings = withListings.size;
  }

  return {
    activeListings: activeListings ?? 0,
    distinctPaidSellersWithActiveListings,
    thresholdPaidSellers: pol.threshold_paid_sellers,
    thresholdActiveListings: pol.threshold_active_listings,
    phase: pol.phase,
  };
}

export async function sellerHasActivePaidSubscription(
  admin: SupabaseClient,
  userId: string
): Promise<{
  active: boolean;
  planCode: string | null;
  planActiveListingLimit: number | null;
}> {
  const now = new Date().toISOString();
  const { data } = await admin
    .from("user_subscriptions")
    .select("status, expires_at, plan:subscription_plans(plan_code, active_listing_limit)")
    .eq("user_id", userId)
    .eq("status", "active")
    .or(`expires_at.is.null,expires_at.gt.${now}`)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!data) {
    return { active: false, planCode: null, planActiveListingLimit: null };
  }

  const row = data as {
    plan?: { plan_code?: string; active_listing_limit?: number | null };
  };
  const code = row.plan?.plan_code ?? null;
  if (!code || code === "free") {
    return { active: false, planCode: code, planActiveListingLimit: null };
  }

  const lim = row.plan?.active_listing_limit;
  return {
    active: true,
    planCode: code,
    planActiveListingLimit:
      lim === null || lim === undefined ? null : Number(lim),
  };
}

export function countActiveListingsFromRows(
  rows: { status: string; expires_at?: string | null }[]
): number {
  return rows.filter((r) => countAsActiveListing(r.status, r.expires_at)).length;
}