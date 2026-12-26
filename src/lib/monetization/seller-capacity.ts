import type { SupabaseClient } from "@supabase/supabase-js";
import {
  isDeveloperUnlimitedPlan,
  resolveSellerListingCapacity,
  type ListingCapacityProfile,
} from "@/lib/monetization/capacity";
import {
  MarketplacePolicyUnavailableError,
  requireMarketplaceMonetizationPolicy,
} from "@/lib/monetization/policy-access";
import type { MarketplaceMonetizationPolicyRow } from "@/lib/monetization/phase-service";
import { sellerHasActivePaidSubscription } from "@/lib/monetization/phase-service";

export type SellerListingCapacityContext = {
  policy: MarketplaceMonetizationPolicyRow;
  cap: number | null;
  unlimited: boolean;
  hasActivePaidSubscription: boolean;
  planCode: string | null;
  planActiveListingLimit: number | null;
};

const STAFF_UNLIMITED_ROLES = new Set(["admin", "super_admin"]);

export function isStaffUnlimitedListerRole(role: string | null | undefined): boolean {
  return !!role && STAFF_UNLIMITED_ROLES.has(role);
}

function developerUnlimited(profile: ListingCapacityProfile, planCode: string | null): boolean {
  if (isDeveloperUnlimitedPlan(profile)) return true;
  return planCode === "developer";
}

/** Full server resolution used by APIs, dashboards and admin surfaces. */
export async function resolveSellerListingCapacityContext(
  admin: SupabaseClient,
  userId: string,
  profile: ListingCapacityProfile & { role?: string | null }
): Promise<SellerListingCapacityContext> {
  const policy = await requireMarketplaceMonetizationPolicy(admin);

  if (isStaffUnlimitedListerRole(profile.role)) {
    return {
      policy,
      cap: null,
      unlimited: true,
      hasActivePaidSubscription: false,
      planCode: null,
      planActiveListingLimit: null,
    };
  }

  const paid = await sellerHasActivePaidSubscription(admin, userId);

  if (developerUnlimited(profile, paid.planCode)) {
    return {
      policy,
      cap: null,
      unlimited: true,
      hasActivePaidSubscription: paid.active,
      planCode: paid.planCode,
      planActiveListingLimit: paid.planActiveListingLimit,
    };
  }

  const cap = resolveSellerListingCapacity(profile, policy.phase, {
    hasActivePaidSubscription: paid.active,
    planActiveListingLimit: paid.planActiveListingLimit,
    planCode: paid.planCode,
  });

  return {
    policy,
    cap,
    unlimited: cap === null,
    hasActivePaidSubscription: paid.active,
    planCode: paid.planCode,
    planActiveListingLimit: paid.planActiveListingLimit,
  };
}

export { MarketplacePolicyUnavailableError };