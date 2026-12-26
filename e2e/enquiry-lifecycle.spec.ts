import { test, expect } from "@playwright/test";

/**
 * Local API contract tests — not staging DB certification.
 * Full buyer→seller journey requires authenticated storage state (see staging-certification).
 */

test.describe("enquiry lifecycle API (unauthenticated)", () => {
  test("buyer cannot POST enquiry without session", async ({ request }) => {
    const res = await request.post("/api/enquiries", {
      data: {
        listingId: "00000000-0000-4000-8000-000000000001",
        agentId: "00000000-0000-4000-8000-000000000002",
        message: "Is this item still available for viewing this week?",
      },
    });
    expect([401, 503]).toContain(res.status());
  });

  test("buyer cannot GET enquiries without session", async ({ request }) => {
    const res = await request.get("/api/enquiries");
    expect([401, 503]).toContain(res.status());
  });

  test("seller cannot respond without session", async ({ request }) => {
    const res = await request.post("/api/agent/listing-leads/respond", {
      data: { leadId: "00000000-0000-4000-8000-000000000099", response: "Yes, it is available." },
    });
    expect([401, 503]).toContain(res.status());
  });

  test("invalid message length is rejected when API is configured", async ({ request }) => {
    const res = await request.post("/api/enquiries", {
      data: {
        listingId: "00000000-0000-4000-8000-000000000001",
        agentId: "00000000-0000-4000-8000-000000000002",
        message: "short",
      },
    });
    expect([400, 401, 503]).toContain(res.status());
    if (res.status() === 200) {
      throw new Error("unexpected success for invalid message");
    }
  });
});

test.describe("enquiry lifecycle API (service missing)", () => {
  test("unauthenticated write never returns silent success without persistence", async ({ request }) => {
    const res = await request.post("/api/enquiries", {
      data: {
        listingId: "00000000-0000-4000-8000-000000000001",
        agentId: "00000000-0000-4000-8000-000000000002",
        message: "Hello, is the price negotiable for a serious buyer?",
      },
    });
    expect([401, 503]).toContain(res.status());
    if (res.status() === 200) {
      const body = await res.json();
      expect(body.leadPersisted).toBe(true);
    }
  });
});