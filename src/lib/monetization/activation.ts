import type {
  MonetizationActivationTrigger,
  MarketplaceMonetizationPhase,
} from "@/lib/monetization/constants";

export function shouldActivateMonetizationPhase(
  phase: MarketplaceMonetizationPhase,
  metrics: { paidSellers: number; activeListings: number },
  thresholds: { thresholdPaidSellers: number; thresholdActiveListings: number }
): MonetizationActivationTrigger | null {
  if (phase === "monetized") return null;
  if (metrics.paidSellers >= thresholds.thresholdPaidSellers) {
    return "paid_sellers";
  }
  if (metrics.activeListings >= thresholds.thresholdActiveListings) {
    return "active_listings";
  }
  return null;
}