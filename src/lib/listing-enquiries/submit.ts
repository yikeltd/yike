import type { SupabaseClient } from "@supabase/supabase-js";
import { captureListingLead } from "@/lib/listing-leads/capture";
import { validateLeadRequest } from "@/lib/leads/validation";
import { generateLeadReference } from "@/lib/leads/reference";
import { normalizeEnquiryMessage } from "./validation";
import { listingBelongsToSeller } from "./access";

export type SubmitMessageEnquiryResult =
  | { ok: true; enquiryId: string; yikeReference: string }
  | { ok: false; code: string; status: number; message: string };

export async function submitMessageListingEnquiry(
  supabase: SupabaseClient,
  admin: SupabaseClient,
  input: {
    buyerUserId: string;
    listingId: string;
    agentId: string;
    message: string;
    sourcePage?: string;
    placement?: string;
  }
): Promise<SubmitMessageEnquiryResult> {
  const message = normalizeEnquiryMessage(input.message);
  if (!message) {
    return {
      ok: false,
      code: "invalid_message",
      status: 400,
      message: "Invalid enquiry message.",
    };
  }

  if (input.buyerUserId === input.agentId) {
    return {
      ok: false,
      code: "self_enquiry",
      status: 400,
      message: "You cannot enquire on your own listing.",
    };
  }

  const ownerOk = await listingBelongsToSeller(supabase, input.listingId, input.agentId);
  if (!ownerOk) {
    return {
      ok: false,
      code: "agent_listing_mismatch",
      status: 400,
      message: "Invalid listing or seller.",
    };
  }

  const validation = await validateLeadRequest(supabase, input.listingId, input.agentId);
  if (!validation.ok) {
    return {
      ok: false,
      code: validation.code,
      status: 400,
      message: validation.publicMessage ?? "This listing is not available for enquiries.",
    };
  }

  const yikeReference = generateLeadReference("NG", validation.listing.title.slice(0, 24));

  const capture = await captureListingLead(admin, {
    listingId: input.listingId,
    sellerId: input.agentId,
    leadUserId: input.buyerUserId,
    leadType: "message",
    sourcePage: input.sourcePage,
    placement: input.placement,
    listingTitle: validation.listing.title,
    metadataExtra: {
      buyer_message: message,
      yike_reference: yikeReference,
      delivery: "persisted",
    },
  });

  if (!capture.ok || !capture.id) {
    return {
      ok: false,
      code: "persist_failed",
      status: 503,
      message: "Could not save your enquiry. Please try again.",
    };
  }

  return { ok: true, enquiryId: capture.id, yikeReference };
}