import assert from "node:assert/strict";
import test from "node:test";
import { buildSearchHref, parseSmartSearchQuery } from "@/lib/smart-search";

test("smart search maps truck body type without corrupt value", () => {
  const parsed = parseSmartSearchQuery("truck in lagos");
  assert.equal(parsed.body_type, "truck");
  const href = buildSearchHref("/search", parsed);
  assert.match(href, /body_type=truck/);
  assert.doesNotMatch(href, /text-bold/);
});

test("smart search maps vehicle condition to vehicles condition query param", () => {
  const parsed = parseSmartSearchQuery("tokunbo toyota camry");
  assert.ok(parsed.vehicle_condition);
  const href = buildSearchHref("/search", parsed);
  assert.match(href, /condition=/);
  assert.doesNotMatch(href, /vehicle_condition=/);
});