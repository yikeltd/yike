import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import {
  GROWTH_LISTING_CAP,
  MONETIZED_LISTING_CAP,
  getListingLimit,
  countAsActiveListing,
} from "@/lib/agent-tiers";
import {
  normalizeAssetType,
  normalizeListingCondition,
  propertyToListingRow,
} from "@/lib/marketplace/listings";
import {
  verticalFromAssetType,
  MARKETPLACE_VERTICALS,
} from "@/lib/marketplace/verticals";
import type { Property } from "@/types/database";

test("Growth-phase free cap defaults to 10 for ordinary sellers", () => {
  assert.equal(GROWTH_LISTING_CAP, 10);
  assert.equal(getListingLimit(null, { phase: "growth" }), 10);
  assert.equal(getListingLimit(undefined, { phase: "growth" }), 10);
  assert.equal(getListingLimit({}, { phase: "growth" }), 10);
  assert.equal(getListingLimit({ listing_limit: null }, { phase: "growth" }), 10);

  const oldAccount = {
    listing_limit: null,
    subscription_plan_code: "free" as const,
    created_at: new Date(Date.now() - 90 * 86_400_000).toISOString(),
    starter_plan_started_at: new Date(Date.now() - 90 * 86_400_000).toISOString(),
  };
  assert.equal(
    getListingLimit(oldAccount, { phase: "growth" }),
    10,
    "Account age must not reduce growth-phase free capacity"
  );
});

test("Monetised-phase free cap defaults to 3 without paid subscription", () => {
  assert.equal(MONETIZED_LISTING_CAP, 3);
  assert.equal(
    getListingLimit({ subscription_plan_code: "free", listing_limit: null }, { phase: "monetized" }),
    3
  );
});

test("Custom profile listing_limit and developer bypass are preserved", () => {
  assert.equal(
    getListingLimit({ listing_limit: 10, listing_limit_reason: "admin:override" }, {
      phase: "growth",
    }),
    10
  );

  assert.equal(
    getListingLimit({ subscription_plan_code: "developer", listing_limit: 5 }, { phase: "growth" }),
    null
  );
});

test("Asset type normalization includes PROPERTY, VEHICLE, and ELECTRONICS", () => {
  assert.equal(normalizeAssetType("PROPERTY"), "PROPERTY");
  assert.equal(normalizeAssetType("VEHICLE"), "VEHICLE");
  assert.equal(normalizeAssetType("AUTO"), "VEHICLE");
  assert.equal(normalizeAssetType("ELECTRONICS"), "ELECTRONICS");
  assert.equal(normalizeAssetType(undefined), "PROPERTY");
  assert.equal(normalizeAssetType(null), "PROPERTY");
  assert.equal(normalizeAssetType("UNKNOWN"), "PROPERTY");
});

test("Vertical registry recognizes electronics vertical as launching", () => {
  assert.equal(verticalFromAssetType("PROPERTY"), "property");
  assert.equal(verticalFromAssetType("VEHICLE"), "vehicle");
  assert.equal(verticalFromAssetType("AUTO"), "vehicle");
  assert.equal(verticalFromAssetType("ELECTRONICS"), "electronics");

  const electronicsVertical = MARKETPLACE_VERTICALS.find((v) => v.id === "electronics");
  assert.ok(electronicsVertical);
  assert.equal(electronicsVertical.assetType, "ELECTRONICS");
  assert.equal(electronicsVertical.status, "launching");
  assert.equal(electronicsVertical.launchFeature, "electronics_marketplace");
  assert.equal(electronicsVertical.createHref, "/agent/listings/electronics");
});

test("Vehicle condition compatibility: legacy 'new' and 'certified' map to canonical conditions", () => {
  assert.equal(normalizeListingCondition("new"), "brand_new");
  assert.equal(normalizeListingCondition("certified"), "refurbished");

  const baseProperty: Property = {
    id: "prop_1",
    agent_id: "agent_1",
    title: "Toyota Camry 2020",
    price: 15000000,
    state: "Lagos",
    city: "Ikeja",
    area: "Alausa",
    property_type: null,
    listing_type: "sale",
    slug: "toyota-camry-2020",
    slug_locked: false,
    seo_title: null,
    seo_description: null,
    description: "Brand new vehicle",
    media_urls: ["https://example.com/img1.webp"],
    media_items: [],
    status: "approved",
    is_verified_listing: true,
    yike_verified: true,
    is_featured: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    expires_at: new Date(Date.now() + 86400000).toISOString(),
    asset_type: "VEHICLE",
    vehicle_condition: "new",
  } as unknown as Property;

  const row1 = propertyToListingRow(baseProperty);
  assert.equal(row1.condition, "brand_new");
});

test("Expiry and capacity consistency: expired listings do not consume active capacity", () => {
  const futureIso = new Date(Date.now() + 86_400_000).toISOString();
  const pastIso = new Date(Date.now() - 86_400_000).toISOString();

  assert.equal(countAsActiveListing("approved", futureIso), true);
  assert.equal(countAsActiveListing("approved", pastIso), false);

  const sellerListings = [
    { id: "1", status: "approved", expires_at: futureIso },
    { id: "2", status: "pending", expires_at: futureIso },
    { id: "3", status: "approved", expires_at: pastIso },
  ];

  const activeCount = sellerListings.filter((l) =>
    countAsActiveListing(l.status, l.expires_at)
  ).length;
  assert.equal(activeCount, 2);
  assert.equal(activeCount < MONETIZED_LISTING_CAP, true);
});

test("Cross-category listing ceiling enforcement shares monetised free cap (3)", () => {
  const sellerId = "agent_universal_1";
  const futureIso = new Date(Date.now() + 86_400_000).toISOString();

  type ListingStub = {
    id: string;
    agent_id: string;
    asset_type: "PROPERTY" | "VEHICLE" | "ELECTRONICS";
    status: "pending" | "approved" | "flagged";
    expires_at: string;
  };

  const sellerListings: ListingStub[] = [
    { id: "1", agent_id: sellerId, asset_type: "PROPERTY", status: "approved", expires_at: futureIso },
    { id: "2", agent_id: sellerId, asset_type: "VEHICLE", status: "pending", expires_at: futureIso },
    { id: "3", agent_id: sellerId, asset_type: "ELECTRONICS", status: "flagged", expires_at: futureIso },
  ];

  const activeCount = sellerListings.filter(
    (l) => l.agent_id === sellerId && countAsActiveListing(l.status, l.expires_at)
  ).length;

  const ceiling = MONETIZED_LISTING_CAP;
  assert.equal(activeCount, 3);
  assert.equal(activeCount >= ceiling, true);
});

test("Database migrations: universal foundation + monetisation policy integrity", () => {
  const foundationPath = path.resolve(
    process.cwd(),
    "supabase/migrations/20261013120000_universal_listing_foundation.sql"
  );
  const monetisationPath = path.resolve(
    process.cwd(),
    "supabase/migrations/20261225120000_marketplace_monetization_policy.sql"
  );

  assert.ok(fs.existsSync(foundationPath));
  assert.ok(fs.existsSync(monetisationPath));

  const foundation = fs.readFileSync(foundationPath, "utf-8");
  const monetisation = fs.readFileSync(monetisationPath, "utf-8");

  assert.ok(
    foundation.includes("CHECK (asset_type IN ('PROPERTY', 'VEHICLE', 'ELECTRONICS'))")
  );
  assert.ok(foundation.includes("FOR UPDATE"));
  assert.ok(
    monetisation.includes("yike_resolve_seller_listing_cap"),
    "Authoritative cap must live in monetisation migration"
  );
  assert.ok(monetisation.includes("DEFAULT 10"));
  assert.ok(monetisation.includes("DEFAULT 3"));
});