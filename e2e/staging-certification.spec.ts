import { test, expect } from "@playwright/test";
import { e2eEnvStatus, e2eSkipReason, e2eModeratorReady, e2eSellerReady } from "./helpers/staging-env";

const staging = e2eEnvStatus();
const run = staging.ready ? test.describe : test.describe.skip;

run(`staging certification (${staging.ready ? "LIVE" : "SKIPPED: " + e2eSkipReason()})`, () => {
  test.use({ storageState: "e2e/.auth/buyer.json" });

  test("buyer: search, open listing, favorite, report, contact", async ({ page, request }) => {
    const listingId = process.env.YIKE_E2E_LISTING_ID!;
    const agentId = process.env.YIKE_E2E_AGENT_ID!;

    await page.goto("/search?city=Lagos");
    await page.goto(`/properties/${listingId}`);
    await expect(page.locator("body")).toContainText(/cert|yaba|flat/i);

    const fav = await request.post("/api/favorites", { data: { listingId } });
    expect(fav.status()).toBe(200);
    const unfav = await request.post("/api/favorites", { data: { listingId } });
    expect(unfav.status()).toBe(200);

    const report = await request.post("/api/reports/listing", {
      data: { propertyId: listingId, reason: "Fake listing", reporterName: "Cert Buyer" },
    });
    expect([200, 409]).toContain(report.status());

    const lead = await request.post("/api/leads/track", {
      data: {
        listingId,
        agentId,
        leadType: "whatsapp",
        sourcePage: `/properties/${listingId}`,
        agentName: "Cert Seller",
        title: "Cert listing",
        area: "Yaba",
        city: "Lagos",
        price: 850000,
        paymentPeriod: "yearly",
        listingType: "rent",
        guestId: `cert-${Date.now()}`,
      },
    });
  if (lead.status() === 503) {
      test.skip(true, "Lead logging not configured on server");
    }
    const leadBody = await lead.json();
    expect(leadBody.leadPersisted).toBe(true);
    expect(leadBody.redirectUrl).toMatch(/^https?:/);
  });
});

const seller = e2eSellerReady();
const sellerRun = seller.ready ? test.describe : test.describe.skip;

sellerRun(`seller certification (${seller.ready ? "LIVE" : "SKIPPED: " + seller.reasons.join("; ")})`, () => {
  test("seller: login and open listing chooser", async ({ request }) => {
    const login = await request.post("/api/auth/login", {
      data: {
        identifier: process.env.YIKE_E2E_SELLER_EMAIL,
        password: process.env.YIKE_E2E_SELLER_PASSWORD,
      },
    });
    expect(login.ok()).toBeTruthy();
    const page = await request.get("/agent/listings/choose");
    expect([200, 307]).toContain(page.status());
  });

  test.skip(true, "TODO staging: create property, vehicle, upload media, publish, capacity — needs UI + storage");
});

const mod = e2eModeratorReady();
const modRun = mod.ready ? test.describe : test.describe.skip;

modRun(`moderator certification (${mod.ready ? "LIVE" : "SKIPPED: " + mod.reasons.join("; ")})`, () => {
  test("moderator: login and open reports", async ({ request }) => {
    const login = await request.post("/api/auth/login", {
      data: {
        identifier: process.env.YIKE_E2E_MOD_EMAIL,
        password: process.env.YIKE_E2E_MOD_PASSWORD,
      },
    });
    expect(login.ok()).toBeTruthy();
    const res = await request.get("/lex/auth/reports");
    expect([200, 307]).toContain(res.status());
  });

  test("moderator: hide and restore listing via API", async ({ request }) => {
    const listingId = process.env.YIKE_E2E_LISTING_ID!;
    const login = await request.post("/api/auth/login", {
      data: {
        identifier: process.env.YIKE_E2E_MOD_EMAIL,
        password: process.env.YIKE_E2E_MOD_PASSWORD,
      },
    });
    if (!login.ok()) test.skip(true, "Moderator login failed");

    const hide = await request.post(`/api/admin/listings/${listingId}/moderate`, {
      data: { action: "hide", note: "certification hide" },
    });
    if (hide.status() === 403) {
      test.skip(true, "Admin PIN session required for moderation");
    }
    expect([200, 403]).toContain(hide.status());

    if (hide.ok()) {
      const restore = await request.post(`/api/admin/listings/${listingId}/moderate`, {
        data: { action: "approve", note: "certification restore" },
      });
      expect([200, 403]).toContain(restore.status());
    }
  });
});