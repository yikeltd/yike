import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { computeSellerDashboardMetrics } from "@/lib/seller-dashboard/metrics";

const now = Date.parse("2026-12-26T12:00:00.000Z");

describe("seller dashboard metrics", () => {
  it("sums views and counts listing windows", () => {
    const metrics = computeSellerDashboardMetrics(
      [
        {
          status: "approved",
          expires_at: "2027-01-01T00:00:00.000Z",
          created_at: new Date(now - 3 * 86_400_000).toISOString(),
          views_count: 10,
        },
        {
          status: "pending",
          expires_at: "2027-01-01T00:00:00.000Z",
          created_at: new Date(now - 10 * 86_400_000).toISOString(),
          views_count: 5,
        },
      ],
      4,
      now
    );
    assert.equal(metrics.totalViews, 15);
    assert.equal(metrics.activeListings, 2);
    assert.equal(metrics.pendingListings, 1);
    assert.equal(metrics.enquiriesLast30Days, 4);
    assert.equal(metrics.newListingsLast7Days, 1);
    assert.equal(metrics.newListingsPrior7Days, 1);
    assert.equal(metrics.listingDeltaLabel, "Same as prior 7 days");
  });

  it("empty dataset", () => {
    const m = computeSellerDashboardMetrics([], 0, now);
    assert.equal(m.totalViews, 0);
    assert.equal(m.listingDeltaLabel, null);
  });

  it("excludes expired approved from active count", () => {
    const m = computeSellerDashboardMetrics(
      [
        {
          status: "approved",
          expires_at: "2025-01-01T00:00:00.000Z",
          created_at: new Date(now - 20 * 86_400_000).toISOString(),
          views_count: 3,
        },
        {
          status: "approved",
          expires_at: "2027-01-01T00:00:00.000Z",
          created_at: new Date(now - 2 * 86_400_000).toISOString(),
          views_count: 7,
        },
      ],
      0,
      now
    );
    assert.equal(m.activeListings, 1);
    assert.equal(m.totalViews, 10);
  });

  it("counts enquiries independently of listing vertical mix", () => {
    const m = computeSellerDashboardMetrics(
      [
        {
          status: "approved",
          expires_at: "2027-01-01T00:00:00.000Z",
          created_at: new Date(now - 1 * 86_400_000).toISOString(),
          views_count: 1,
        },
      ],
      12,
      now
    );
    assert.equal(m.enquiriesLast30Days, 12);
  });
});