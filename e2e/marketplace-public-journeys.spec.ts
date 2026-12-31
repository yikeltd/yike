import { test, expect } from "@playwright/test";

test.describe("buyer discovery (public)", () => {
  test("homepage → search → filter query → listing detail shell", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Yike/i);

    await page.goto("/search?city=Lagos&listing_type=rent");
    await expect(page.locator("body")).toContainText(/search|listing|property/i, {
      timeout: 15_000,
    });

    await page.goto("/vehicles?sort=newest");
    await expect(page.locator("body")).toContainText(/vehicle|car|automotive/i);

    const detailLink = page.locator('a[href^="/properties/"], a[href^="/vehicles/"]').first();
    if (await detailLink.count()) {
      await detailLink.click();
      await expect(page.locator("body")).not.toBeEmpty();
    }
  });

  test("favorites API rejects unauthenticated toggle", async ({ request }) => {
    const res = await request.post("/api/favorites", {
      data: { listingId: "00000000-0000-0000-0000-000000000099" },
    });
    expect([401, 503]).toContain(res.status());
  });

  test("listing report API validates payload", async ({ request }) => {
    const res = await request.post("/api/reports/listing", { data: {} });
    expect([400, 503]).toContain(res.status());
  });
});

test.describe("seller entry (public)", () => {
  test("choose listing category requires auth redirect or chooser UI", async ({ page }) => {
    await page.goto("/agent/listings/choose");
    await expect(page).toHaveURL(/\/(agent\/listings\/choose|auth\/login)/);
  });
});