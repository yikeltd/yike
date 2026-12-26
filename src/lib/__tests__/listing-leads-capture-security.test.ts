/**
 * Security-focused tests for lead capture attribution (MOCKED — not DB/RLS).
 */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { SupabaseClient } from "@supabase/supabase-js";
import { listingBelongsToSeller } from "@/lib/listing-enquiries/access";

function mockSupabaseWithListing(agentId: string) {
  return {
    from(table: string) {
      return {
        select() {
          return this;
        },
        eq(_col: string, _val: unknown) {
          return this;
        },
        maybeSingle: async () => {
          if (table === "properties") {
            return { data: { agent_id: agentId }, error: null };
          }
          return { data: null, error: null };
        },
      };
    },
  } as unknown as SupabaseClient;
}

describe("listing lead capture attribution (MOCKED)", () => {
  it("rejects seller/listing mismatch before capture attribution", async () => {
    const client = mockSupabaseWithListing("seller-a");
    assert.equal(await listingBelongsToSeller(client, "listing-1", "seller-a"), true);
    assert.equal(await listingBelongsToSeller(client, "listing-1", "seller-b"), false);
  });
});