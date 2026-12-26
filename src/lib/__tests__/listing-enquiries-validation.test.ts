import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  enquiryMessageError,
  normalizeEnquiryMessage,
  normalizeSellerResponse,
} from "@/lib/listing-enquiries/validation";

describe("listing enquiry validation", () => {
  it("requires minimum buyer message length", () => {
    assert.equal(normalizeEnquiryMessage("too short"), null);
    assert.ok(normalizeEnquiryMessage("Is this still available today?"));
    assert.ok(enquiryMessageError("hi")?.includes("12 characters"));
  });

  it("validates seller responses", () => {
    assert.equal(normalizeSellerResponse("ok"), null);
    assert.ok(normalizeSellerResponse("Yes, still available for pickup in Lekki."));
  });
});