import type { Property } from "@/types/database";
import type { AgentProfileSlice } from "@/lib/agent-tiers";
import { isVerifiedAgent } from "@/lib/utils";

/** Listing passed Yike's listing verification (field / document), not seller marketing copy. */
export function isListingVerified(property: Pick<Property, "is_verified_listing" | "yike_verified">) {
  return Boolean(property.yike_verified || property.is_verified_listing);
}

/** Seller identity / business verification — does not mean the property was inspected. */
export function isSellerIdentityVerified(agent: AgentProfileSlice | null | undefined) {
  return agent ? isVerifiedAgent(agent) : false;
}

type VehicleExtras = {
  vin_verified?: boolean;
  inspection_passed?: boolean;
  accident_free_verified?: boolean;
};

/** Structured inspection signals stored on the listing — separate from seller badge. */
export function hasVerifiedInspectionRecord(
  property: Pick<Property, "extras"> & { asset_type?: string | null }
): boolean {
  if (property.asset_type && property.asset_type !== "VEHICLE") return false;
  const ex = (property.extras ?? {}) as VehicleExtras;
  return Boolean(ex.vin_verified || ex.inspection_passed || ex.accident_free_verified);
}

export const VERIFIED_LISTING_FILTER_LABEL = "Listing verified";
export const VERIFIED_SELLER_TOOLTIP =
  "Verified seller identity — this is not a property or vehicle inspection.";