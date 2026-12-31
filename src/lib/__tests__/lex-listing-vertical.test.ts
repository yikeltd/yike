import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  lexVerticalAssetFilter,
  parseLexListingVertical,
} from "@/lib/admin/lex-listing-vertical";

describe("lex listing vertical filters", () => {
  it("parses vertical keys", () => {
    assert.equal(parseLexListingVertical("electronics"), "electronics");
    assert.equal(parseLexListingVertical(undefined), "all");
  });

  it("maps to asset filters", () => {
    assert.deepEqual(lexVerticalAssetFilter("electronics"), { eq: "ELECTRONICS" });
    assert.deepEqual(lexVerticalAssetFilter("property")?.or?.includes("PROPERTY"), true);
    assert.equal(lexVerticalAssetFilter("all"), null);
  });

  it("isolates electronics from vehicle vertical filters", () => {
    const vehicle = lexVerticalAssetFilter("vehicle");
    const electronics = lexVerticalAssetFilter("electronics");
    assert.notEqual(vehicle?.eq, electronics?.eq);
    assert.equal(electronics?.eq, "ELECTRONICS");
  });
});