import type { SupabaseClient } from "@supabase/supabase-js";
import type { ListingCapacityProfile } from "@/lib/monetization/capacity";
import { buildListingLimitReachedMessage } from "@/lib/monetization/messages";
import { resolveListingCapacityContextForSeller } from "@/lib/monetization/listing-capacity";
import { MarketplacePolicyUnavailableError } from "@/lib/monetization/seller-capacity";

const ACTIVE_STATUSES = ["pending", "approved", "flagged"] as const;

export type ListingPrecheckProfile = ListingCapacityProfile & {
  role?: string | null;
};

export async function countSellerActiveListings(
  admin: SupabaseClient,
  userId: string
): Promise<number> {
  const nowIso = new Date().toISOString();
  const { count, error } = await admin
    .from("properties")
    .select("id", { count: "exact", head: true })
    .eq("agent_id", userId)
    .in("status", [...ACTIVE_STATUSES])
    .or(`expires_at.is.null,expires_at.gt.${nowIso}`);

  if (error) {
    throw new Error(error.message);
  }
  return count ?? 0;
}

export async function precheckNewActiveListing(
  admin: SupabaseClient,
  userId: string,
  profile: ListingPrecheckProfile
): Promise<
  | { ok: true; activeCount: number; cap: number | null }
  | { ok: false; message: string; httpStatus: number }
> {
  try {
    const ctx = await resolveListingCapacityContextForSeller(admin, userId, profile);
    const activeCount = await countSellerActiveListings(admin, userId);

    if (ctx.unlimited || ctx.cap === null) {
      return { ok: true, activeCount, cap: null };
    }

    if (activeCount >= ctx.cap) {
      return {
        ok: false,
        httpStatus: 400,
        message: buildListingLimitReachedMessage({
          cap: ctx.cap,
          activeCount,
          phase: ctx.policy.phase,
          hasActivePaidSubscription: ctx.hasActivePaidSubscription,
        }),
      };
    }

    return { ok: true, activeCount, cap: ctx.cap };
  } catch (err) {
    if (err instanceof MarketplacePolicyUnavailableError) {
      return {
        ok: false,
        httpStatus: 503,
        message:
          "Listing publish is temporarily unavailable. Try again in a few minutes.",
      };
    }
    throw err;
  }
}