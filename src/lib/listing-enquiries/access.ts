import type { SupabaseClient } from "@supabase/supabase-js";

export async function sellerOwnsListingLead(
  admin: SupabaseClient,
  sellerId: string,
  leadId: string
): Promise<boolean> {
  const { data } = await admin
    .from("listing_leads")
    .select("id")
    .eq("id", leadId)
    .eq("seller_id", sellerId)
    .maybeSingle();
  return Boolean(data?.id);
}

export async function buyerOwnsListingLead(
  admin: SupabaseClient,
  buyerUserId: string,
  leadId: string
): Promise<boolean> {
  const { data } = await admin
    .from("listing_leads")
    .select("id")
    .eq("id", leadId)
    .eq("lead_user_id", buyerUserId)
    .maybeSingle();
  return Boolean(data?.id);
}

/** Listing must belong to the seller for new written enquiries. */
export async function listingBelongsToSeller(
  supabase: SupabaseClient,
  listingId: string,
  sellerId: string
): Promise<boolean> {
  const { data } = await supabase
    .from("properties")
    .select("agent_id")
    .eq("id", listingId)
    .maybeSingle();
  return data?.agent_id === sellerId;
}