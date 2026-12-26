import type { ListingValues } from "../types";

export type ElectronicsPayload = Record<string, unknown>;

export function valuesToElectronicsPayload(
  values: ListingValues,
  opts: { listingId?: string; mediaUrls?: string[] } = {}
): ElectronicsPayload {
  const mediaUrls =
    opts.mediaUrls ?? (Array.isArray(values.media_urls) ? (values.media_urls as string[]) : []);

  return {
    id: opts.listingId,
    product_category: values.product_category,
    brand: values.brand,
    model: values.model,
    item_condition: values.item_condition,
    warranty: values.warranty,
    title: values.title,
    description: values.description,
    price: values.price,
    state: values.state,
    city: values.city,
    area: values.area || values.city,
    media_urls: mediaUrls,
  };
}