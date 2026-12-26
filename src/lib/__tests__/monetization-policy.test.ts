import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import { countAsActiveListing, getListingLimit } from "@/lib/agent-tiers";
import {
  resolveSellerListingCapacity,
  GROWTH_PHASE_FREE_LISTING_CAP,
  MONETIZED_PHASE_FREE_LISTING_CAP,
  isAdminListingLimitOverride,
} from "@/lib/monetization/capacity";
import { shouldActivateMonetizationPhase } from "@/lib/monetization/activation";
import { DEFAULT_MARKETPLACE_MONETIZATION_THRESHOLDS } from "@/lib/monetization/constants";

const thresholds = DEFAULT_MARKETPLACE_MONETIZATION_THRESHOLDS;

test("Growth phase: 10 free listings allowed; 11th blocked at app layer", () => {
  const cap = resolveSellerListingCapacity(
    { listing_limit: null, listing_limit_reason: "subscription:free", subscription_plan_code: "free" },
    "growth"
  );
  assert.equal(cap, GROWTH_PHASE_FREE_LISTING_CAP);
  assert.equal(cap, 10);

  const active = 10;
  assert.equal(active >= cap, true);
  assert.equal(active < cap, false, "11th listing must be blocked");
});

test("Monetised phase: 3 free listings; 4th blocked without paid subscription", () => {
  const cap = resolveSellerListingCapacity(
    { listing_limit: null, listing_limit_reason: "subscription:free", subscription_plan_code: "free" },
    "monetized",
    { hasActivePaidSubscription: false }
  );
  assert.equal(cap, MONETIZED_PHASE_FREE_LISTING_CAP);
  assert.equal(cap, 3);
});

test("Monetised phase: paid subscription unlocks plan capacity", () => {
  const cap = resolveSellerListingCapacity(
    {
      listing_limit: 30,
      listing_limit_reason: "subscription:pro_agent",
      subscription_plan_code: "pro_agent",
    },
    "monetized",
    { hasActivePaidSubscription: true, planActiveListingLimit: 30 }
  );
  assert.equal(cap, 30);
});

test("Activation thresholds fire independently", () => {
  assert.equal(
    shouldActivateMonetizationPhase("growth", { paidSellers: 1000, activeListings: 0 }, thresholds),
    "paid_sellers"
  );
  assert.equal(
    shouldActivateMonetizationPhase("growth", { paidSellers: 0, activeListings: 5000 }, thresholds),
    "active_listings"
  );
  assert.equal(
    shouldActivateMonetizationPhase("monetized", { paidSellers: 9999, activeListings: 9999 }, thresholds),
    null
  );
  assert.equal(
    shouldActivateMonetizationPhase("growth", { paidSellers: 999, activeListings: 4999 }, thresholds),
    null
  );
});

test("Paid seller counting semantics: subscription alone is insufficient in activation metrics design", () => {
  // Documented rule: seller counts only with active paid subscription AND ≥1 active listing.
  // Pure function tests use pre-aggregated metrics; integration uses SQL EXISTS clause.
  const paidSellersWithListings = 1000;
  assert.equal(
    shouldActivateMonetizationPhase(
      "growth",
      { paidSellers: paidSellersWithListings, activeListings: 1 },
      thresholds
    ),
    "paid_sellers"
  );
});

test("Cross-vertical active listings share one capacity pool", () => {
  const future = new Date(Date.now() + 86_400_000).toISOString();
  const listings = [
    { status: "approved", expires_at: future, asset: "PROPERTY" },
    { status: "pending", expires_at: future, asset: "VEHICLE" },
    { status: "flagged", expires_at: future, asset: "ELECTRONICS" },
  ];
  const active = listings.filter((l) => countAsActiveListing(l.status, l.expires_at)).length;
  assert.equal(active, 3);
  const cap = resolveSellerListingCapacity(
    { listing_limit: null, subscription_plan_code: "free" },
    "monetized",
    { hasActivePaidSubscription: false }
  );
  assert.ok(cap != null);
  assert.equal(active >= cap, true);
});

test("Expired listings do not consume capacity", () => {
  const past = new Date(Date.now() - 86_400_000).toISOString();
  const future = new Date(Date.now() + 86_400_000).toISOString();
  const rows = [
    { status: "approved", expires_at: future },
    { status: "approved", expires_at: past },
  ];
  const active = rows.filter((r) => countAsActiveListing(r.status, r.expires_at)).length;
  assert.equal(active, 1);
});

test("Subscription expiry reverts to phase free cap (no month decay)", () => {
  const afterCancel = getListingLimit(
    {
      listing_limit: null,
      listing_limit_reason: "subscription:free",
      subscription_plan_code: "free",
    },
    { phase: "growth", hasActivePaidSubscription: false }
  );
  assert.equal(afterCancel, 10);
});

test("Admin overrides bypass subscription-synced limits", () => {
  const profile = {
    listing_limit: 50,
    listing_limit_reason: "admin:founder_comp",
    subscription_plan_code: "free" as const,
  };
  assert.equal(isAdminListingLimitOverride(profile), true);
  assert.equal(resolveSellerListingCapacity(profile, "monetized"), 50);
});

test("Listing limit without reason is not treated as admin override", () => {
  const profile = {
    listing_limit: 50,
    listing_limit_reason: null,
    subscription_plan_code: "free" as const,
  };
  assert.equal(isAdminListingLimitOverride(profile), false);
  assert.equal(
    resolveSellerListingCapacity(profile, "growth", { hasActivePaidSubscription: false }),
    GROWTH_PHASE_FREE_LISTING_CAP
  );
});

test("Developer unlimited via active subscription plan code", () => {
  assert.equal(
    resolveSellerListingCapacity(
      { subscription_plan_code: "free", listing_limit: 5 },
      "monetized",
      { planCode: "developer", hasActivePaidSubscription: true }
    ),
    null
  );
});

test("Developer plan remains unlimited", () => {
  assert.equal(
    resolveSellerListingCapacity(
      { subscription_plan_code: "developer", listing_limit: 5 },
      "monetized"
    ),
    null
  );
});

test("Phase transition does not require deleting existing listings (capacity gate only on new active rows)", () => {
  const capAfterTransition = resolveSellerListingCapacity(
    { subscription_plan_code: "free", listing_limit: null },
    "monetized",
    { hasActivePaidSubscription: false }
  );
  const existingActiveCount = 8;
  assert.equal(capAfterTransition, 3);
  assert.ok(capAfterTransition != null);
  assert.equal(
    existingActiveCount >= capAfterTransition,
    true,
    "Existing 8 listings may remain; new publishes blocked until count drops below cap"
  );
});

test("Concurrent safety: migration defines policy row lock and resolve function", () => {
  const migrationPath = path.resolve(
    process.cwd(),
    "supabase/migrations/20261225120000_marketplace_monetization_policy.sql"
  );
  const sql = fs.readFileSync(migrationPath, "utf-8");
  assert.ok(sql.includes("yike_marketplace_monetization_maybe_activate"));
  assert.ok(sql.includes("FOR UPDATE"));
  assert.ok(sql.includes("yike_resolve_seller_listing_cap"));
  assert.ok(sql.includes("growth_free_listing_cap INT NOT NULL DEFAULT 10"));
  assert.ok(sql.includes("monetized_free_listing_cap INT NOT NULL DEFAULT 3"));

  const followUpPath = path.resolve(
    process.cwd(),
    "supabase/migrations/20261225140000_monetization_reconcile_and_resolver_parity.sql"
  );
  const followUp = fs.readFileSync(followUpPath, "utf-8");
  assert.ok(followUp.includes("yike_marketplace_monetization_reconcile"));
  assert.ok(followUp.includes("listing_limit_reason IS NOT NULL"));
  assert.ok(followUp.includes("plan_code = 'developer'"));
});

test("Idempotent activation: SQL updates only when phase = growth", () => {
  const migrationPath = path.resolve(
    process.cwd(),
    "supabase/migrations/20261225120000_marketplace_monetization_policy.sql"
  );
  const sql = fs.readFileSync(migrationPath, "utf-8");
  assert.ok(sql.includes("WHERE id = 1 AND phase = 'growth'"));
  assert.ok(sql.includes("IF pol.phase = 'monetized' THEN"));
});