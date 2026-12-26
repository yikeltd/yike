import type { ListingLeadStatus } from "@/lib/listing-leads/constants";

export type ListingEnquiryMetadata = {
  buyer_message?: string;
  seller_response?: string;
  responded_at?: string;
  yike_reference?: string;
  delivery?: "persisted" | "redirect_only";
};

export type BuyerListingEnquiry = {
  id: string;
  listing_id: string | null;
  seller_id: string;
  lead_type: string;
  status: ListingLeadStatus;
  created_at: string;
  updated_at: string;
  metadata: ListingEnquiryMetadata;
  listing?: {
    id: string;
    title: string;
    slug: string | null;
    asset_type: string | null;
    city: string | null;
    area: string | null;
  } | null;
};