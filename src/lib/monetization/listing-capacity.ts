import type { SupabaseClient } from "@supabase/supabase-js";
import {
  resolveSellerListingCapacityContext,
  type SellerListingCapacityContext,
} from "@/lib/monetization/seller-capacity";
import type { ListingCapacityProfile } from "@/lib/monetization/capacity";

export type { SellerListingCapacityContext };

/** Server-side capacity for pre-insert checks (DB trigger is authoritative). */
export async function resolveListingCapacityForSeller(
  admin: SupabaseClient,
  userId: string,
  profile: ListingCapacityProfile & { role?: string | null }
): Promise<number | null> {
  const ctx = await resolveSellerListingCapacityContext(admin, userId, profile);
  return ctx.cap;
}

export async function resolveListingCapacityContextForSeller(
  admin: SupabaseClient,
  userId: string,
  profile: ListingCapacityProfile & { role?: string | null }
): Promise<SellerListingCapacityContext> {
  return resolveSellerListingCapacityContext(admin, userId, profile);
}