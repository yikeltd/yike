import type { SupabaseClient } from "@supabase/supabase-js";
import type { ListingEnquiryMetadata } from "./types";
import { normalizeSellerResponse } from "./validation";

export async function recordSellerEnquiryResponse(
  admin: SupabaseClient,
  input: {
    sellerId: string;
    leadId: string;
    responseText: string;
  }
): Promise<{
  ok: boolean;
  error?: string;
  buyerUserId?: string | null;
  notificationDelivered?: boolean;
  alreadyResponded?: boolean;
}> {
  const response = normalizeSellerResponse(input.responseText);
  if (!response) {
    return { ok: false, error: "Invalid response." };
  }

  const { data: lead, error: readErr } = await admin
    .from("listing_leads")
    .select("id, seller_id, lead_user_id, lead_type, metadata, listing_id")
    .eq("id", input.leadId)
    .maybeSingle();

  if (readErr || !lead || lead.seller_id !== input.sellerId) {
    return { ok: false, error: "Enquiry not found." };
  }

  if (lead.lead_type !== "message") {
    return { ok: false, error: "Only written enquiries accept in-app replies." };
  }

  const prev = lead.metadata as ListingEnquiryMetadata;
  if (prev.seller_response?.trim() === response) {
    return {
      ok: true,
      buyerUserId: lead.lead_user_id as string | null,
      alreadyResponded: true,
      notificationDelivered: false,
    };
  }

  const metadata = {
    ...prev,
    seller_response: response,
    responded_at: new Date().toISOString(),
  };

  const { error: updateErr } = await admin
    .from("listing_leads")
    .update({
      metadata,
      status: "contacted",
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.leadId)
    .eq("seller_id", input.sellerId);

  if (updateErr) {
    return { ok: false, error: "Could not save response." };
  }

  const buyerUserId = lead.lead_user_id as string | null;
  let notificationDelivered = false;
  if (buyerUserId) {
    const { error: notifyErr } = await admin.from("user_notifications").insert({
      recipient_user_id: buyerUserId,
      title: "Seller replied to your enquiry",
      body: response.slice(0, 160),
      action_url: "/agent/enquiries",
      category: "listing_enquiry",
      priority: "normal",
    });
    notificationDelivered = !notifyErr;
    if (notifyErr) {
      console.warn("[listing-enquiries/respond] notification failed", notifyErr.message);
    }
  }

  return { ok: true, buyerUserId, notificationDelivered };
}