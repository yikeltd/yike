import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { listingPath } from "@/lib/marketplace/listing-path";

/** Lex moderation public links must route per vertical (MOCKED IDs). */
describe("listingPath for Lex moderation preview", () => {
  it("routes electronics approved listings to /electronics", () => {
    assert.equal(
      listingPath({ id: "x", slug: "iphone-13", asset_type: "ELECTRONICS" }),
      "/electronics/iphone-13"
    );
  });

  it("routes vehicles to /vehicles", () => {
    assert.equal(
      listingPath({ id: "x", slug: "camry-2020", asset_type: "VEHICLE" }),
      "/vehicles/camry-2020"
    );
  });
});