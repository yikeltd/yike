import type { Profile } from "@/types/database";
import {
  DEFAULT_MARKETPLACE_MONETIZATION_THRESHOLDS,
  type MarketplaceMonetizationPhase,
} from "@/lib/monetization/constants";
import { isPaidPlan, type SubscriptionPlanCode } from "@/lib/subscriptions/constants";

export type ListingCapacityProfile = Partial<
  Pick<Profile, "listing_limit" | "listing_limit_reason" | "subscription_plan_code">
>;

export const GROWTH_PHASE_FREE_LISTING_CAP =
  DEFAULT_MARKETPLACE_MONETIZATION_THRESHOLDS.growthFreeListingCap;

export const MONETIZED_PHASE_FREE_LISTING_CAP =
  DEFAULT_MARKETPLACE_MONETIZATION_THRESHOLDS.monetizedFreeListingCap;

export const GROWTH_LISTING_CAP = GROWTH_PHASE_FREE_LISTING_CAP;
export const MONETIZED_LISTING_CAP = MONETIZED_PHASE_FREE_LISTING_CAP;

/** @deprecated Use phase-aware resolver — growth cap only. */
export const UNVERIFIED_AGENT_LISTING_LIMIT = GROWTH_PHASE_FREE_LISTING_CAP;

export function phaseFreeListingCap(phase: MarketplaceMonetizationPhase): number {
  return phase === "growth"
    ? GROWTH_PHASE_FREE_LISTING_CAP
    : MONETIZED_PHASE_FREE_LISTING_CAP;
}

/** Staff-set limits only when reason is present and not subscription-synced. */
export function isAdminListingLimitOverride(
  profile: ListingCapacityProfile | null | undefined
): boolean {
  if (!profile) return false;
  const limit = profile.listing_limit;
  if (limit === null || limit === undefined || limit <= 0) return false;
  const reason = profile.listing_limit_reason?.trim();
  if (!reason) return false;
  return !reason.startsWith("subscription:");
}

export function hasPaidSubscriptionPlanCode(
  planCode: string | null | undefined
): planCode is SubscriptionPlanCode {
  if (!planCode || planCode === "free") return false;
  return isPaidPlan(planCode as SubscriptionPlanCode);
}

export function isDeveloperUnlimitedPlan(
  profile: ListingCapacityProfile | null | undefined,
  activePlanCode?: string | null
): boolean {
  if (activePlanCode === "developer") return true;
  return profile?.subscription_plan_code === "developer";
}

/**
 * App-layer capacity resolver — must stay aligned with
 * `public.yike_resolve_seller_listing_cap` in SQL migrations.
 */
export function resolveSellerListingCapacity(
  profile: ListingCapacityProfile | null | undefined,
  phase: MarketplaceMonetizationPhase,
  options?: {
    hasActivePaidSubscription?: boolean;
    planActiveListingLimit?: number | null;
    planCode?: string | null;
  }
): number | null {
  if (isDeveloperUnlimitedPlan(profile, options?.planCode)) {
    return null;
  }

  if (!profile) {
    return phaseFreeListingCap(phase);
  }

  if (isAdminListingLimitOverride(profile)) {
    return profile.listing_limit as number;
  }

  const freeCap = phaseFreeListingCap(phase);
  const paid =
    options?.hasActivePaidSubscription ??
    hasPaidSubscriptionPlanCode(options?.planCode ?? profile.subscription_plan_code);

  if (paid) {
    const planCap =
      options?.planActiveListingLimit ??
      (profile.listing_limit != null &&
      profile.listing_limit > 0 &&
      (profile.listing_limit_reason?.startsWith("subscription:") ?? false)
        ? profile.listing_limit
        : null);

    if (planCap != null && planCap > 0) {
      return Math.max(freeCap, planCap);
    }
  }

  return freeCap;
}

export function getListingLimitForPhase(
  profile: ListingCapacityProfile | null | undefined,
  phase: MarketplaceMonetizationPhase,
  options?: {
    hasActivePaidSubscription?: boolean;
    planActiveListingLimit?: number | null;
    planCode?: string | null;
  }
): number | null {
  return resolveSellerListingCapacity(profile, phase, options);
}