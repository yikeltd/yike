import type { SupabaseClient } from "@supabase/supabase-js";
import type { Profile } from "@/types/database";
import { phaseFreeListingCap } from "@/lib/monetization/capacity";
import { resolveSellerListingCapacityContext } from "@/lib/monetization/seller-capacity";
import type { MarketplaceMonetizationPhase } from "@/lib/monetization/constants";
import {
  resolveStarterPlanInfo,
  type StarterPlanInfo,
} from "@/lib/subscriptions/starter-plan";

export type AdminSellerListingCapacitySnapshot = {
  marketplacePhase: MarketplaceMonetizationPhase;
  phaseFreeCap: number;
  effectiveListingLimit: number | null;
  listingCapacityUnlimited: boolean;
  starterInfo: StarterPlanInfo;
};

export async function getAdminSellerListingCapacitySnapshot(
  admin: SupabaseClient,
  profile: Profile
): Promise<AdminSellerListingCapacitySnapshot> {
  const ctx = await resolveSellerListingCapacityContext(admin, profile.id, profile);
  const starterInfo = resolveStarterPlanInfo(profile, ctx.policy);

  return {
    marketplacePhase: ctx.policy.phase,
    phaseFreeCap: phaseFreeListingCap(ctx.policy.phase),
    effectiveListingLimit: ctx.unlimited ? null : ctx.cap,
    listingCapacityUnlimited: ctx.unlimited,
    starterInfo,
  };
}