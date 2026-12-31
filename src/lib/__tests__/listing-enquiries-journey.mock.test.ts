/**
 * MOCKED enquiry journey tests — in-memory Supabase stubs.
 * NOT database or RLS certification; label mocks explicitly in CI docs.
 */
import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buyerOwnsListingLead,
  sellerOwnsListingLead,
  listingBelongsToSeller,
} from "@/lib/listing-enquiries/access";
import { recordSellerEnquiryResponse } from "@/lib/listing-enquiries/respond";
import { captureListingLead } from "@/lib/listing-leads/capture";

export const FIXTURE = {
  buyerId: "buyer-11111111-1111-4111-8111-111111111111",
  sellerA: "seller-aaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  sellerB: "seller-bbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
  listingA: "list-aaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  leadId: "lead-cccc-cccc-4ccc-8ccc-cccccccccccc",
} as const;

type LeadRow = {
  id: string;
  listing_id: string | null;
  seller_id: string;
  lead_user_id: string | null;
  lead_type: string;
  status: string;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

function createMockStore() {
  const properties = new Map<string, { agent_id: string }>();
  const leads = new Map<string, LeadRow>();
  const notifications: unknown[] = [];
  let notifyFails = false;

  properties.set(FIXTURE.listingA, { agent_id: FIXTURE.sellerA });
  leads.set(FIXTURE.leadId, {
    id: FIXTURE.leadId,
    listing_id: FIXTURE.listingA,
    seller_id: FIXTURE.sellerA,
    lead_user_id: FIXTURE.buyerId,
    lead_type: "message",
    status: "new",
    metadata: { buyer_message: "Hello" },
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  });

  const from = (table: string) => {
    const chain = (ops: Record<string, unknown>) => {
      const api = {
        eq(col: string, val: unknown) {
          return chain({ ...ops, eq: [...((ops.eq as [string, unknown][]) ?? []), [col, val]] });
        },
        gte(col: string, val: unknown) {
          return chain({ ...ops, gte: [...((ops.gte as [string, unknown][]) ?? []), [col, val]] });
        },
        limit() {
          return api;
        },
        select(_cols?: string) {
          return api;
        },
        maybeSingle: async () => {
          if (table === "properties") {
            const id = (ops.eq as [string, unknown][] | undefined)?.find(([c]) => c === "id")?.[1];
            const row = id ? properties.get(String(id)) : undefined;
            return { data: row ? { agent_id: row.agent_id } : null, error: null };
          }
          if (table === "listing_leads") {
            const eqs = (ops.eq as [string, unknown][]) ?? [];
            const gtes = (ops.gte as [string, unknown][]) ?? [];
            let candidates = [...leads.values()];
            for (const [col, val] of eqs) {
              candidates = candidates.filter(
                (r) => (r as Record<string, unknown>)[col] === val
              );
            }
            for (const [col, val] of gtes) {
              const min = String(val);
              candidates = candidates.filter(
                (r) => String((r as Record<string, unknown>)[col]) >= min
              );
            }
            const row = candidates[0];
            if (!row) return { data: null, error: null };
            return { data: { ...row }, error: null };
          }
          return { data: null, error: null };
        },
        single: async () => {
          const { data, error } = await api.maybeSingle();
          if (!data) return { data: null, error: { message: "not found" } };
          return { data, error };
        },
        update(payload: Record<string, unknown>) {
          return {
            eq(col: string, val: unknown) {
              return {
                async eq(col2: string, val2: unknown) {
                  const lead = leads.get(FIXTURE.leadId);
                  const row = lead as Record<string, unknown>;
                  if (!lead || row[col] !== val || row[col2] !== val2) {
                    return { error: { message: "not found" } };
                  }
                  Object.assign(lead, payload);
                  return { error: null };
                },
              };
            },
          };
        },
        insert(payload: Record<string, unknown> | Record<string, unknown>[]) {
          if (table === "user_notifications") {
            const result = notifyFails
              ? { error: { message: "fail" } }
              : (() => {
                  notifications.push(payload);
                  return { error: null };
                })();
            return {
              then(
                onFulfilled?: (v: typeof result) => unknown,
                onRejected?: (e: unknown) => unknown
              ) {
                return Promise.resolve(result).then(onFulfilled, onRejected);
              },
            };
          }
          const rows = Array.isArray(payload) ? payload : [payload];
          const inserted = rows.map((r) => {
            const id = `lead-${leads.size + 1}`;
            const row: LeadRow = {
              id,
              listing_id: (r.listing_id as string) ?? null,
              seller_id: r.seller_id as string,
              lead_user_id: (r.lead_user_id as string) ?? null,
              lead_type: r.lead_type as string,
              status: (r.status as string) ?? "new",
              metadata: (r.metadata as Record<string, unknown>) ?? {},
              created_at: (r.created_at as string) ?? new Date().toISOString(),
              updated_at: (r.updated_at as string) ?? new Date().toISOString(),
            };
            leads.set(id, row);
            return { id };
          });
          return {
            select: () => ({
              single: async () => ({ data: inserted[0], error: null }),
            }),
          };
        },
      };
      return api;
    };
    return chain({});
  };

  return {
    client: { from } as unknown as SupabaseClient,
    leads,
    notifications,
    setNotifyFails(v: boolean) {
      notifyFails = v;
    },
  };
}

describe("listing enquiries journey (MOCKED — not DB/RLS)", () => {
  let store: ReturnType<typeof createMockStore>;

  beforeEach(() => {
    store = createMockStore();
  });

  it("seller scope: only owner sees lead", async () => {
    assert.equal(await sellerOwnsListingLead(store.client, FIXTURE.sellerA, FIXTURE.leadId), true);
    assert.equal(await sellerOwnsListingLead(store.client, FIXTURE.sellerB, FIXTURE.leadId), false);
  });

  it("buyer scope: only owner reads lead", async () => {
    assert.equal(await buyerOwnsListingLead(store.client, FIXTURE.buyerId, FIXTURE.leadId), true);
    assert.equal(
      await buyerOwnsListingLead(store.client, "other-buyer", FIXTURE.leadId),
      false
    );
  });

  it("listing belongs to seller for new enquiries", async () => {
    assert.equal(
      await listingBelongsToSeller(store.client, FIXTURE.listingA, FIXTURE.sellerA),
      true
    );
    assert.equal(
      await listingBelongsToSeller(store.client, FIXTURE.listingA, FIXTURE.sellerB),
      false
    );
  });

  it("seller response saves when notification insert fails", async () => {
    store.setNotifyFails(true);
    const res = await recordSellerEnquiryResponse(store.client, {
      sellerId: FIXTURE.sellerA,
      leadId: FIXTURE.leadId,
      responseText: "Yes, still available for viewing.",
    });
    assert.equal(res.ok, true);
    assert.equal(res.notificationDelivered, false);
    const lead = store.leads.get(FIXTURE.leadId);
    assert.equal((lead?.metadata as { seller_response?: string }).seller_response, "Yes, still available for viewing.");
    assert.equal(store.notifications.length, 0);
  });

  it("duplicate seller response is idempotent", async () => {
    const text = "Same reply text for idempotency.";
    const first = await recordSellerEnquiryResponse(store.client, {
      sellerId: FIXTURE.sellerA,
      leadId: FIXTURE.leadId,
      responseText: text,
    });
    assert.equal(first.ok, true);
    assert.equal(first.alreadyResponded, undefined);
    const second = await recordSellerEnquiryResponse(store.client, {
      sellerId: FIXTURE.sellerA,
      leadId: FIXTURE.leadId,
      responseText: text,
    });
    assert.equal(second.ok, true);
    assert.equal(second.alreadyResponded, true);
  });

  it("seller cannot respond to another seller's enquiry", async () => {
    const res = await recordSellerEnquiryResponse(store.client, {
      sellerId: FIXTURE.sellerB,
      leadId: FIXTURE.leadId,
      responseText: "Not your lead.",
    });
    assert.equal(res.ok, false);
  });

  it("concurrent duplicate captures resolve to one lead id", async () => {
    const first = await captureListingLead(store.client, {
      listingId: FIXTURE.listingA,
      sellerId: FIXTURE.sellerA,
      leadUserId: FIXTURE.buyerId,
      leadType: "message",
    });
    const [second, third] = await Promise.all([
      captureListingLead(store.client, {
        listingId: FIXTURE.listingA,
        sellerId: FIXTURE.sellerA,
        leadUserId: FIXTURE.buyerId,
        leadType: "message",
      }),
      captureListingLead(store.client, {
        listingId: FIXTURE.listingA,
        sellerId: FIXTURE.sellerA,
        leadUserId: FIXTURE.buyerId,
        leadType: "message",
      }),
    ]);
    assert.equal(first.id, second.id);
    assert.equal(second.id, third.id);
    assert.equal(second.skipped, true);
  });

  it("duplicate capture within window returns skipped with same id", async () => {
    const first = await captureListingLead(store.client, {
      listingId: FIXTURE.listingA,
      sellerId: FIXTURE.sellerA,
      leadUserId: FIXTURE.buyerId,
      leadType: "message",
    });
    assert.equal(first.ok, true);
    assert.ok(first.id);
    const second = await captureListingLead(store.client, {
      listingId: FIXTURE.listingA,
      sellerId: FIXTURE.sellerA,
      leadUserId: FIXTURE.buyerId,
      leadType: "message",
    });
    assert.equal(second.skipped, true);
    assert.equal(second.id, first.id);
  });
});