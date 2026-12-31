import type { MarketplaceMonetizationPhase } from "@/lib/monetization/constants";

export function buildListingLimitReachedMessage(input: {
  cap: number;
  activeCount: number;
  phase: MarketplaceMonetizationPhase;
  hasActivePaidSubscription: boolean;
}): string {
  const { cap, activeCount, phase, hasActivePaidSubscription } = input;

  if (activeCount > cap) {
    return (
      `You have ${activeCount} active listings, which is above your current limit of ${cap}. ` +
      "Archive expired listings or wait for moderation outcomes. " +
      (phase === "monetized" && !hasActivePaidSubscription
        ? "Subscribe to a paid plan to list more than the free tier."
        : "Upgrade your subscription for a higher listing capacity.")
    );
  }

  if (phase === "monetized" && !hasActivePaidSubscription) {
    return (
      `You've reached the ${cap} free active listings allowed after marketplace monetisation. ` +
      "Subscribe to a paid plan to add more listings."
    );
  }

  return (
    `You've reached your current limit of ${cap} active listings across all categories. ` +
    "Boosts are separate from listing capacity."
  );
}

export function marketplacePhaseLabel(phase: MarketplaceMonetizationPhase): string {
  return phase === "growth" ? "Growth" : "Monetised";
}

export function formatFreeTierCapacityMessage(
  phase: MarketplaceMonetizationPhase,
  growthCap: number,
  monetizedCap: number
): string {
  if (phase === "growth") {
    return `Up to ${growthCap} active listings during marketplace growth (free tier).`;
  }
  return `Up to ${monetizedCap} free active listings after monetisation; paid plans unlock more.`;
}