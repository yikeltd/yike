import type { DiscoverHub } from "@/types/database";

export type PropertySearchParams = {
  listing_type?: string;
  state?: string;
  city?: string;
  area?: string;
  min_price?: number;
  max_price?: number;
  bedrooms?: number;
  property_type?: string;
  q?: string;
  featured?: boolean;
  verified_only?: boolean;
  bathrooms?: number;
  hub?: DiscoverHub;
  amenity?: string;
};

/** Whether listing search needs batched refinement (location intent beyond ilike). */
export function propertySearchNeedsClientPass(params: PropertySearchParams): boolean {
  return Boolean(params.state || params.city || params.area);
}
