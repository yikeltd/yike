import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { normalizeSellerResponse } from "@/lib/listing-enquiries/validation";

describe("seller response validation", () => {
  it("rejects empty replies", () => {
    assert.equal(normalizeSellerResponse("   "), null);
  });

  it("accepts substantive reply", () => {
    assert.ok(normalizeSellerResponse("Yes, you can inspect tomorrow at 2pm."));
  });
});