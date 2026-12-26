import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { hubRequiresClientMatch, matchesHub } from "@/lib/hub-filters";
import type { Property } from "@/types/database";

describe("hub SQL migration", () => {
  it("student and affordable hubs no longer require client-only pass", () => {
    assert.equal(hubRequiresClientMatch("student"), false);
    assert.equal(hubRequiresClientMatch("affordable"), false);
  });
});

describe("matchesHub student heuristics", () => {
  const base = {
    listing_type: "rent",
    property_type: "flat",
    price: 1_200_000,
    city: "Lagos",
    area: "Yaba",
    title: "Flat near campus",
    description: "Walk to university",
  } as Property;

  it("matches student keywords", () => {
    assert.equal(matchesHub(base, "student"), true);
  });

  it("matches affordable rent under cap", () => {
    assert.equal(
      matchesHub({ ...base, price: 600_000, title: "Room", description: "" }, "affordable"),
      true
    );
  });
});