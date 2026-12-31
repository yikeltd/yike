import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  migrateSavedSearchesIfNeeded,
  normalizedCriteriaKey,
  saveSavedSearch,
  removeSavedSearchByHref,
  SAVED_SEARCH_V2_KEY,
} from "@/lib/saved-searches/store";

const memory = new Map<string, string>();

beforeEach(() => {
  memory.clear();
  // @ts-expect-error test shim
  global.window = {
    dispatchEvent: () => true,
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  // @ts-expect-error test shim
  global.localStorage = {
    getItem: (k: string) => memory.get(k) ?? null,
    setItem: (k: string, v: string) => memory.set(k, v),
    removeItem: (k: string) => memory.delete(k),
  };
});

afterEach(() => {
  // @ts-expect-error cleanup
  delete global.localStorage;
});

describe("saved search store", () => {
  it("normalizes criteria for duplicate detection", () => {
    const a = normalizedCriteriaKey("/search?city=Lagos&sort=newest");
    const b = normalizedCriteriaKey("/search?sort=newest&city=Lagos");
    assert.equal(a, b);
  });

  it("migrates legacy v0 storage into v2", () => {
    memory.set(
      "yike_saved_searches",
      JSON.stringify([{ label: "Lekki", href: "/search?city=Lekki", savedAt: 1 }])
    );
    const items = migrateSavedSearchesIfNeeded();
    assert.equal(items.length, 1);
    assert.equal(items[0].label, "Lekki");
    assert.ok(memory.get(SAVED_SEARCH_V2_KEY));
  });

  it("dedupes on save by normalized href", () => {
    saveSavedSearch({ label: "A", href: "/vehicles?q=toyota" });
    saveSavedSearch({ label: "B", href: "/vehicles?q=toyota&page=2" });
    const items = migrateSavedSearchesIfNeeded();
    assert.equal(items.length, 1);
    assert.equal(items[0].label, "B");
  });

  it("tolerates malformed legacy json", () => {
    memory.set("yike_saved_searches_v1", "{not-json");
    const items = migrateSavedSearchesIfNeeded();
    assert.equal(items.length, 0);
  });

  it("merges v0, v1 and preserves distinct canonical filters", () => {
    memory.set(
      "yike_saved_searches",
      JSON.stringify([{ label: "Old", href: "/search?state=Lagos", savedAt: 1 }])
    );
    memory.set(
      "yike_saved_searches_v1",
      JSON.stringify([{ title: "V1", queryUrl: "/vehicles?make=Toyota", createdAt: "2026-01-02T00:00:00.000Z" }])
    );
    saveSavedSearch({ label: "New", href: "/electronics?q=laptop" });
    const items = migrateSavedSearchesIfNeeded();
    assert.equal(items.length, 3);
    const hrefs = items.map((i) => i.href).sort();
    assert.deepEqual(hrefs, ["/electronics?q=laptop", "/search?state=Lagos", "/vehicles?make=Toyota"]);
  });

  it("keeps non-array legacy payload without throwing", () => {
    memory.set("yike_saved_searches", JSON.stringify({ broken: true }));
    assert.equal(migrateSavedSearchesIfNeeded().length, 0);
  });

  it("remove by href", () => {
    saveSavedSearch({ label: "X", href: "/electronics?q=phone" });
    removeSavedSearchByHref("/electronics?q=phone");
    assert.equal(migrateSavedSearchesIfNeeded().length, 0);
  });
});