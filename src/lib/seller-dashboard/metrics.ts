import type { Property } from "@/types/database";
import { countAsActiveListing } from "@/lib/agent-tiers";
import { isListingExpired } from "@/lib/listing-lifecycle";

export type SellerDashboardMetrics = {
  activeListings: number;
  pendingListings: number;
  expiredListings: number;
  totalViews: number;
  enquiriesLast30Days: number;
  newListingsLast7Days: number;
  newListingsPrior7Days: number;
  listingDeltaLabel: string | null;
};

type Row = Pick<Property, "status" | "expires_at" | "created_at" | "views_count">;

const MS_DAY = 86_400_000;

export function computeSellerDashboardMetrics(
  rows: Row[],
  enquiriesLast30Days: number,
  now = Date.now()
): SellerDashboardMetrics {
  const activeListings = rows.filter((p) => countAsActiveListing(p.status, p.expires_at)).length;
  const pendingListings = rows.filter((p) => p.status === "pending").length;
  const expiredListings = rows.filter(
    (p) => p.status === "approved" && isListingExpired(p)
  ).length;

  let totalViews = 0;
  for (const p of rows) {
    const v = p.views_count ?? 0;
    if (Number.isFinite(v) && v > 0) totalViews += v;
  }

  const sevenDaysAgo = now - 7 * MS_DAY;
  const fourteenDaysAgo = now - 14 * MS_DAY;

  let newListingsLast7Days = 0;
  let newListingsPrior7Days = 0;
  for (const p of rows) {
    const t = Date.parse(p.created_at);
    if (Number.isNaN(t)) continue;
    if (t >= sevenDaysAgo) newListingsLast7Days += 1;
    else if (t >= fourteenDaysAgo && t < sevenDaysAgo) newListingsPrior7Days += 1;
  }

  let listingDeltaLabel: string | null = null;
  if (newListingsLast7Days > 0 || newListingsPrior7Days > 0) {
    const delta = newListingsLast7Days - newListingsPrior7Days;
    if (delta > 0) listingDeltaLabel = `+${delta} new vs prior 7 days`;
    else if (delta < 0) listingDeltaLabel = `${delta} vs prior 7 days`;
    else listingDeltaLabel = "Same as prior 7 days";
  }

  return {
    activeListings,
    pendingListings,
    expiredListings,
    totalViews,
    enquiriesLast30Days,
    newListingsLast7Days,
    newListingsPrior7Days,
    listingDeltaLabel,
  };
}