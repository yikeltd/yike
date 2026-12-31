import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  validateListingReportInput,
  findDuplicateOpenReport,
} from "@/lib/reports/submit-listing-report";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isListingReportRateLimited } from "@/lib/reports/ip-rate-limit";

describe("listing report validation", () => {
  it("requires propertyId and reason", () => {
    assert.equal(validateListingReportInput({ propertyId: "", reason: "" }), "propertyId and reason required");
  });

  it("rejects unknown reasons", () => {
    assert.equal(
      validateListingReportInput({ propertyId: "abc", reason: "not a real reason" }),
      "Invalid reason"
    );
  });
});

describe("listing report rate limit", () => {
  it("blocks after burst", () => {
    const key = `test-${Date.now()}`;
    let limited = false;
    for (let i = 0; i < 15; i++) {
      if (isListingReportRateLimited(key)) limited = true;
    }
    assert.equal(limited, true);
  });
});

describe("duplicate open report detection", () => {
  it("returns existing id for same user", async () => {
    const mock = {
      from() {
        return {
          select() {
            return {
              eq() {
                return {
                  in() {
                    return {
                      limit() {
                        return {
                          eq() {
                            return {
                              maybeSingle: async () => ({ data: { id: "r-1" } }),
                            };
                          },
                        };
                      },
                    };
                  },
                };
              },
            };
          },
        };
      },
    } as unknown as SupabaseClient;

    const dup = await findDuplicateOpenReport(mock, {
      propertyId: "p-1",
      reason: "Fake listing",
      reporterUserId: "u-1",
    });
    assert.equal(dup, "r-1");
  });
});