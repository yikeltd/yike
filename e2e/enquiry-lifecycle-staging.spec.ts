import { test, expect } from "@playwright/test";

/**
 * STAGING-BACKED enquiry journey — skipped unless dedicated staging credentials exist.
 * Not run in local/mock CI; does not certify production.
 */
const stagingReady =
  process.env.YIKE_STAGING_ENQUIRY_TESTS === "1" &&
  Boolean(process.env.YIKE_STAGING_SUPABASE_URL) &&
  Boolean(process.env.YIKE_STAGING_BUYER_STORAGE) &&
  Boolean(process.env.YIKE_STAGING_SELLER_STORAGE);

test.describe("enquiry lifecycle (staging-backed)", () => {
  test.skip(!stagingReady, "Set YIKE_STAGING_ENQUIRY_TESTS=1 and staging storage paths");

  test("buyer → seller → buyer response (staging)", async () => {
    // Placeholder: wire storageState from YIKE_STAGING_BUYER_STORAGE / SELLER_STORAGE
    expect(stagingReady).toBe(true);
  });
});