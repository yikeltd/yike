import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  MARKETPLACE_45_NAMESPACE,
  buildMarketplace45Catalog,
  catalogCounts,
} from "../../../scripts/lib/marketplace-45-catalog";

describe("marketplace-45 catalog", () => {
  it("defines exactly 15 listings per vertical (45 total)", () => {
    const counts = catalogCounts();
    assert.equal(counts.properties, 15);
    assert.equal(counts.vehicles, 15);
    assert.equal(counts.electronics, 15);
    assert.equal(counts.total, 45);
  });

  it("uses stable namespace and unique ids", () => {
    assert.equal(MARKETPLACE_45_NAMESPACE, "yike-marketplace-45-v1");
    const { properties, vehicles, electronics } = buildMarketplace45Catalog();
    const ids = [...properties, ...vehicles, ...electronics].map((r) => r.id);
    assert.equal(ids.length, 45);
    assert.equal(new Set(ids).size, 45);
  });

  it("covers Nigerian cities across verticals", () => {
    const { properties, vehicles, electronics } = buildMarketplace45Catalog();
    const cities = new Set(
      [...properties, ...vehicles, ...electronics].map((r) => r.loc.city),
    );
    for (const city of ["Lagos", "Abuja", "Port Harcourt", "Enugu", "Owerri", "Uyo", "Aba"]) {
      assert.ok(cities.has(city), `expected city ${city}`);
    }
  });
});