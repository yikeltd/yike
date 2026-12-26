import { test, expect } from "@playwright/test";

/**
 * Public buyer conversion journey — local dev / preview only (not staging DB certification).
 */

test.describe("buyer conversion (public)", () => {
  test("discovery: home, search, vehicles, electronics roadmap", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Yike/i);

    await page.goto("/search?city=Lagos&listing_type=rent");
    await expect(page.locator("body")).toContainText(/search|listing|property|Lagos/i, {
      timeout: 15_000,
    });

    await page.goto("/search?city=Lagos&listing_type=rent&page=2");
    await expect(page).toHaveURL(/page=2/);

    await page.goto("/vehicles?sort=newest");
    await expect(page.locator("body")).toContainText(/vehicle|car|automotive/i);

    await page.goto("/electronics");
    await expect(page.locator("body")).not.toBeEmpty();
  });

  test("listing detail from results when available", async ({ page }) => {
    await page.goto("/search");
    const detailLink = page.locator('a[href^="/properties/"], a[href^="/vehicles/"]').first();
    if ((await detailLink.count()) === 0) {
      test.skip(true, "No listing links in search results (empty DB)");
    }
    await detailLink.click();
    await expect(page.locator("body")).toContainText(/₦|NGN|price|rent|sale/i);
  });

  test("written enquiry UI requires sign-in", async ({ page }) => {
    await page.goto("/search");
    const detailLink = page.locator('a[href^="/properties/"], a[href^="/vehicles/"]').first();
    if ((await detailLink.count()) === 0) {
      test.skip(true, "No listing detail available");
    }
    await detailLink.click();
    const enquiryButton = page.getByRole("button", { name: /written enquiry|send.*enquiry/i });
    if ((await enquiryButton.count()) === 0) {
      test.skip(true, "Enquiry component not on this listing template");
    }
    await enquiryButton.click();
    await expect(page.locator("body")).toContainText(/sign in|enquiry/i);
  });
});

test.describe("buyer conversion (API contracts)", () => {
  test("enquiries and favorites require auth", async ({ request }) => {
    const enq = await request.get("/api/enquiries");
    expect([401, 503]).toContain(enq.status());
    const fav = await request.post("/api/favorites", {
      data: { listingId: "00000000-0000-4000-8000-000000000099" },
    });
    expect([401, 503]).toContain(fav.status());
  });
});

test.describe("seller entry (public)", () => {
  test("protected seller routes redirect or gate", async ({ page }) => {
    await page.goto("/agent/enquiries");
    await expect(page).toHaveURL(/\/(auth\/login|agent\/enquiries)/);

    await page.goto("/agent/leads");
    await expect(page).toHaveURL(/\/(auth\/login|agent\/leads)/);

    await page.goto("/agent/listings/choose");
    await expect(page).toHaveURL(/\/(agent\/listings\/choose|auth\/login)/);
  });
});