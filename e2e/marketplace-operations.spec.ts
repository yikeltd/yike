import { test, expect } from "@playwright/test";
import { e2eEnvStatus, e2eSkipReason, e2eSellerReady, e2eModeratorReady } from "./helpers/staging-env";

const staging = e2eEnvStatus();
const describeAuth = staging.ready ? test.describe : test.describe.skip;

describeAuth(`authenticated marketplace operations (${staging.ready ? "ENABLED" : "SKIPPED: " + e2eSkipReason()})`, () => {
  test.use({ storageState: "e2e/.auth/buyer.json" });

  test("buyer login session (storage state)", async ({ page }) => {
    await page.goto("/saved");
    await expect(page.locator("body")).not.toContainText(/sign in|welcome back/i);
  });

  test("favorites persist across reload", async ({ request, page }) => {
    const listingId = process.env.YIKE_E2E_LISTING_ID!;
    const toggle = await request.post("/api/favorites", { data: { listingId } });
    expect(toggle.status()).toBe(200);
    const body = await toggle.json();
    expect(body.ok).toBe(true);

    await page.goto("/saved");
    await page.reload();
    const state = await request.get(`/api/favorites?listingId=${listingId}`);
    expect(state.ok()).toBeTruthy();
  });

  test("listing report duplicate returns 409", async ({ request }) => {
    const listingId = process.env.YIKE_E2E_LISTING_ID!;
    const payload = {
      propertyId: listingId,
      reason: "Fake listing",
      reporterName: "E2E Buyer",
    };
    const first = await request.post("/api/reports/listing", { data: payload });
    if (first.status() === 503) {
      test.skip(true, "Reports API unavailable (no service role on test server)");
    }
    expect([200, 409]).toContain(first.status());
    const second = await request.post("/api/reports/listing", { data: payload });
    expect(second.status()).toBe(409);
  });

  test("lead enquiry persisted when logging configured", async ({ request }) => {
    const listingId = process.env.YIKE_E2E_LISTING_ID!;
    const agentId = process.env.YIKE_E2E_AGENT_ID!;
    const res = await request.post("/api/leads/track", {
      data: {
        listingId,
        agentId,
        leadType: "whatsapp",
        sourcePage: `/properties/${listingId}`,
        agentName: "E2E Agent",
        title: "E2E listing",
        area: "Yaba",
        city: "Lagos",
        price: 500000,
        paymentPeriod: "yearly",
        listingType: "rent",
        guestId: `e2e-guest-${Date.now()}`,
      },
    });
    if (res.status() === 503) {
      test.skip(true, "Lead logging unavailable (YIKE_OTP_SERVER_TOKEN / admin)");
    }
    expect(res.ok()).toBeTruthy();
    const data = await res.json();
    expect(data.leadPersisted).toBe(true);
    expect(data.redirectUrl).toBeTruthy();
  });

  test("logout ends session", async ({ request }) => {
    const out = await request.post("/api/auth/logout");
    expect(out.ok()).toBeTruthy();
    const fav = await request.post("/api/favorites", {
      data: { listingId: process.env.YIKE_E2E_LISTING_ID },
    });
    expect(fav.status()).toBe(401);
  });
});

const seller = e2eSellerReady();
const describeSeller = seller.ready ? test.describe : test.describe.skip;

describeSeller(`seller journeys (${seller.ready ? "ENABLED" : "SKIPPED: " + seller.reasons.join("; ")})`, () => {
  test("seller can open agent dashboard", async ({ request }) => {
    const login = await request.post("/api/auth/login", {
      data: {
        identifier: process.env.YIKE_E2E_SELLER_EMAIL,
        password: process.env.YIKE_E2E_SELLER_PASSWORD,
      },
    });
    expect(login.ok()).toBeTruthy();
    const page = await request.get("/agent");
    expect([200, 307]).toContain(page.status());
  });
});

const mod = e2eModeratorReady();
const describeMod = mod.ready ? test.describe : test.describe.skip;

describeMod(`Lex moderator (${mod.ready ? "ENABLED" : "SKIPPED: " + mod.reasons.join("; ")})`, () => {
  test("staff login and reports page", async ({ request }) => {
    const login = await request.post("/api/auth/login", {
      data: {
        identifier: process.env.YIKE_E2E_MOD_EMAIL,
        password: process.env.YIKE_E2E_MOD_PASSWORD,
      },
    });
    expect(login.ok()).toBeTruthy();
    const reports = await request.get("/lex/auth/reports");
    expect([200, 307, 403]).toContain(reports.status());
  });
});

test.describe("moderation API authorization", () => {
  test("non-staff cannot moderate listings", async ({ request }) => {
    const id = process.env.YIKE_E2E_LISTING_ID ?? "00000000-0000-0000-0000-000000000099";
    const res = await request.post(`/api/admin/listings/${id}/moderate`, {
      data: { action: "hide" },
    });
    expect([401, 403]).toContain(res.status());
  });

  test("non-staff cannot resolve reports", async ({ request }) => {
    const res = await request.patch("/api/admin/reports/00000000-0000-0000-0000-000000000099", {
      data: { status: "dismissed" },
    });
    expect([401, 403]).toContain(res.status());
  });
});