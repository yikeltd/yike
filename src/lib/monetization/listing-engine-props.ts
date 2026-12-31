import { createAdminClient } from "@/lib/supabase/admin";
import { PROFILE_LISTING_CAPACITY_SELECT } from "@/lib/monetization/profile-fields";
import {
  countSellerActiveListings,
  precheckNewActiveListing,
} from "@/lib/monetization/listing-precheck";

export type ListingEngineCapacityProps = {
  listingCapacityLimit: number | null;
  activeListingCount: number;
};

/** Server props for ListingEngine client guard (API + DB remain authoritative). */
export async function loadListingEngineCapacityProps(
  userId: string
): Promise<ListingEngineCapacityProps> {
  const admin = createAdminClient();
  if (!admin) {
    return { listingCapacityLimit: null, activeListingCount: 0 };
  }

  const { data: capProfile } = await admin
    .from("profiles")
    .select(PROFILE_LISTING_CAPACITY_SELECT)
    .eq("id", userId)
    .single();

  if (!capProfile) {
    return { listingCapacityLimit: null, activeListingCount: 0 };
  }

  const gate = await precheckNewActiveListing(admin, userId, capProfile);
  if (gate.ok) {
    return {
      listingCapacityLimit: gate.cap,
      activeListingCount: gate.activeCount,
    };
  }

  return {
    listingCapacityLimit: null,
    activeListingCount: await countSellerActiveListings(admin, userId),
  };
}