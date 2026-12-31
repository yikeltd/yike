import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { listingIsSavable, toggleUserFavorite, userHasFavorite } from "@/lib/favorites/toggle";

type MockState = {
  favorites: Set<string>;
  listings: Record<
    string,
    {
      status: string;
      expires_at: string | null;
      availability_status?: string | null;
      moderation_state?: string | null;
    }
  >;
};

function mockSupabase(state: MockState): SupabaseClient {
  return {
    from(table: string) {
      if (table === "favorites") {
        return {
          select() {
            return {
              eq(_c: string, userId: string) {
                return {
                  eq(_c2: string, listingId: string) {
                    return {
                      maybeSingle: async () => ({
                        data: state.favorites.has(`${userId}:${listingId}`)
                          ? { id: "fav-1" }
                          : null,
                      }),
                    };
                  },
                };
              },
            };
          },
          delete() {
            return {
              eq(_c: string, userId: string) {
                return {
                  eq(_c2: string, listingId: string) {
                    state.favorites.delete(`${userId}:${listingId}`);
                    return Promise.resolve({ error: null });
                  },
                };
              },
            };
          },
          insert(row: { user_id: string; property_id: string }) {
            state.favorites.add(`${row.user_id}:${row.property_id}`);
            return Promise.resolve({ error: null });
          },
        };
      }
      if (table === "properties") {
        return {
          select() {
            return {
              eq(_c: string, listingId: string) {
                return {
                  maybeSingle: async () => {
                    const listing = state.listings[listingId];
                    if (!listing) return { data: null };
                    return {
                      data: {
                        id: listingId,
                        status: listing.status,
                        expires_at: listing.expires_at,
                        availability_status: listing.availability_status ?? "available",
                        moderation_state: listing.moderation_state ?? null,
                      },
                    };
                  },
                };
              },
            };
          },
        };
      }
      throw new Error(`unexpected table ${table}`);
    },
  } as unknown as SupabaseClient;
}

describe("listingIsSavable", () => {
  it("allows approved non-expired listings", async () => {
    const supabase = mockSupabase({
      favorites: new Set(),
      listings: {
        a: {
          status: "approved",
          expires_at: new Date(Date.now() + 86_400_000).toISOString(),
        },
      },
    });
    assert.equal(await listingIsSavable(supabase, "a"), true);
  });

  it("blocks pending listings", async () => {
    const supabase = mockSupabase({
      favorites: new Set(),
      listings: { b: { status: "pending", expires_at: null } },
    });
    assert.equal(await listingIsSavable(supabase, "b"), false);
  });
});

describe("favorites toggle", () => {
  it("inserts then removes favorite for approved listing", async () => {
    const state: MockState = {
      favorites: new Set<string>(),
      listings: {
        "listing-1": {
          status: "approved",
          expires_at: new Date(Date.now() + 86_400_000).toISOString(),
        },
      },
    };
    const supabase = mockSupabase(state);
    const userId = "user-1";

    assert.equal(await userHasFavorite(supabase, userId, "listing-1"), false);

    const add = await toggleUserFavorite(supabase, userId, "listing-1");
    assert.equal(add.ok, true);
    if (add.ok) assert.equal(add.saved, true);

    const remove = await toggleUserFavorite(supabase, userId, "listing-1");
    assert.equal(remove.ok, true);
    if (remove.ok) assert.equal(remove.saved, false);
  });

  it("rejects saving unavailable listings", async () => {
    const supabase = mockSupabase({
      favorites: new Set(),
      listings: {
        "listing-2": { status: "pending", expires_at: null },
      },
    });
    const result = await toggleUserFavorite(supabase, "user-1", "listing-2");
    assert.equal(result.ok, false);
  });
});