import assert from "node:assert/strict";
import { describe, it } from "node:test";

/**
 * Documents DB function `yike_refresh_listing_report_thresholds` (20250627100000).
 * Legacy trigger no longer sets status=hidden at 3 open reports; thresholds flag review instead.
 */
function thresholdFlags(openCount: number) {
  return {
    report_review_recommended: openCount >= 3,
    soft_hold_recommended: openCount >= 5,
    moderation_pending_review: openCount >= 3,
    moderation_flagged: openCount >= 5,
  };
}

describe("listing report thresholds (SQL parity)", () => {
  it("recommends review at 3 open reports", () => {
    const t = thresholdFlags(3);
    assert.equal(t.report_review_recommended, true);
    assert.equal(t.soft_hold_recommended, false);
  });

  it("recommends soft hold at 5 open reports", () => {
    const t = thresholdFlags(5);
    assert.equal(t.soft_hold_recommended, true);
    assert.equal(t.moderation_flagged, true);
  });

  it("no flags below 3", () => {
    const t = thresholdFlags(2);
    assert.equal(t.report_review_recommended, false);
    assert.equal(t.soft_hold_recommended, false);
  });
});