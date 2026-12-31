import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isActionRateLimited } from "@/lib/api/rate-limit";

function mockAdmin(events: string[]) {
  return {
    from(table: string) {
      if (table !== "api_abuse_events") throw new Error(table);
      return {
        select() {
          return {
            eq() {
              return {
                eq() {
                  return {
                    gte: async () => ({ count: events.length, error: null }),
                  };
                },
              };
            },
          };
        },
        insert(row: { bucket_key: string; action_type: string }) {
          events.push(`${row.bucket_key}:${row.action_type}`);
          return Promise.resolve({ error: null });
        },
      };
    },
  } as unknown as SupabaseClient;
}

describe("shared rate limit", () => {
  it("uses DB counter when admin client available", async () => {
    const events: string[] = [];
    const admin = mockAdmin(events);
    const rule = { max: 2, windowMs: 60_000 };
    assert.equal(await isActionRateLimited(admin, "ip:1", "report", rule), false);
    assert.equal(await isActionRateLimited(admin, "ip:1", "report", rule), false);
    assert.equal(await isActionRateLimited(admin, "ip:1", "report", rule), true);
  });
});