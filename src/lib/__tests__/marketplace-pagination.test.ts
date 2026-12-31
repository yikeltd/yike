import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  normalizeVehicleSortMode,
  vehiclePageOffset,
} from "@/lib/marketplace/listings";
import { propertySearchNeedsClientPass } from "@/lib/property-search";

describe("vehicle pagination helpers", () => {
  it("normalizes sort modes", () => {
    assert.equal(normalizeVehicleSortMode(undefined, false), "newest");
    assert.equal(normalizeVehicleSortMode("price_asc", false), "price_asc");
    assert.equal(normalizeVehicleSortMode("garbage", true), "featured");
  });

  it("computes stable page offsets", () => {
    assert.equal(vehiclePageOffset(1, 24), 0);
    assert.equal(vehiclePageOffset(2, 24), 24);
    assert.equal(vehiclePageOffset(0, 24), 0);
    assert.equal(vehiclePageOffset(3, 10), 20);
    assert.equal(vehiclePageOffset(2, 48), 48);
  });

  it("does not overlap adjacent pages for fixed page size", () => {
    const pageSize = 24;
    const page1End = vehiclePageOffset(1, pageSize) + pageSize;
    const page2Start = vehiclePageOffset(2, pageSize);
    assert.equal(page1End, page2Start);
  });
});

describe("property pagination client-pass detection", () => {
  it("flags location filters that need intent refinement", () => {
    assert.equal(propertySearchNeedsClientPass({ city: "Lagos" }), true);
    assert.equal(propertySearchNeedsClientPass({ hub: "student" }), false);
    assert.equal(propertySearchNeedsClientPass({ hub: "affordable" }), false);
    assert.equal(propertySearchNeedsClientPass({ amenity: "pool" }), false);
  });
});
