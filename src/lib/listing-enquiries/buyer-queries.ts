import type { SupabaseClient } from "@supabase/supabase-js";
import type { BuyerListingEnquiry } from "./types";

const SELECT =
  "id, listing_id, seller_id, lead_type, status, created_at, updated_at, metadata, listing:properties(id, title, slug, asset_type, city, area)";

/**
 * Always scopes to `buyerUserId` — safe for service-role clients.
 */
export async function listBuyerMessageEnquiries(
  client: SupabaseClient,
  buyerUserId: string,
  limit = 50
): Promise<{ enquiries: BuyerListingEnquiry[]; error?: string }> {
  const uid = buyerUserId.trim();
  if (!uid) {
    return { enquiries: [], error: "missing_buyer" };
  }

  const { data, error } = await client
    .from("listing_leads")
    .select(SELECT)
    .eq("lead_user_id", uid)
    .eq("lead_type", "message")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    return { enquiries: [], error: error.message };
  }

  return { enquiries: (data ?? []) as unknown as BuyerListingEnquiry[] };
}