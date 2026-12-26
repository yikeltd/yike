/** Marketplace monetisation phase — centrally configured in DB; defaults below for tests/fallback. */
export type MarketplaceMonetizationPhase = "growth" | "monetized";

export type MarketplaceMonetizationThresholds = {
  growthFreeListingCap: number;
  monetizedFreeListingCap: number;
  thresholdPaidSellers: number;
  thresholdActiveListings: number;
};

export const DEFAULT_MARKETPLACE_MONETIZATION_THRESHOLDS: MarketplaceMonetizationThresholds =
  {
    growthFreeListingCap: 10,
    monetizedFreeListingCap: 3,
    thresholdPaidSellers: 1_000,
    thresholdActiveListings: 5_000,
  };

export type MonetizationActivationTrigger = "paid_sellers" | "active_listings";

export type MonetizationActivationEvidence = {
  paid_sellers: number;
  active_listings: number;
  threshold_paid_sellers: number;
  threshold_active_listings: number;
};