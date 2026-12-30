import { test, expect } from "@playwright/test";

test.describe("homepage hero vertical selector", () => {
  test("mobile shows Vehicles, Properties and Electronics", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Vehicles" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Properties" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Electronics" })).toBeVisible();
    await page.screenshot({
      path: "/opt/cursor/artifacts/yike-homepage-hero-mobile.png",
      fullPage: false,
    });
  });

  test("desktop hero tabs include Electronics", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    await expect(page.getByRole("tab", { name: /Vehicles/i })).toBeVisible();
    await expect(page.getByRole("tab", { name: /Properties/i })).toBeVisible();
    await expect(page.getByRole("tab", { name: /Electronics/i })).toBeVisible();
    await page.screenshot({
      path: "/opt/cursor/artifacts/yike-homepage-hero-desktop.png",
      fullPage: false,
    });
  });

  test("electronics browse href works", async ({ page }) => {
    await page.goto("/electronics");
    await expect(page).toHaveURL(/\/electronics/);
    await expect(page.locator("body")).not.toBeEmpty();
  });
});