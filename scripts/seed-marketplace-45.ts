/**
 * Idempotent seed: exactly 45 marketplace listings (15 property, 15 vehicle, 15 electronics).
 *
 * Safety: refuses production `hlpojfurfldvcxfxhveg` unless ALLOW_PRODUCTION_SEED=1.
 * Target: sandbox `gyxemepnrkwxocgzfbeo` or local Supabase via .env.local.
 *
 * Usage:
 *   npx tsx --env-file=.env.local scripts/seed-marketplace-45.ts --dry-run
 *   npx tsx --env-file=.env.local scripts/seed-marketplace-45.ts
 *   npx tsx --env-file=.env.local scripts/seed-marketplace-45.ts --validate-only
 *   npx tsx --env-file=.env.local scripts/seed-marketplace-45.ts --purge
 *
 * Docs: docs/engineering/MARKETPLACE_45_SEED.md
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  MARKETPLACE_45_NAMESPACE,
  SEED_45_SELLERS,
  buildMarketplace45Catalog,
  catalogCounts,
  type Seed45Electronics,
  type Seed45Property,
  type Seed45Vehicle,
} from "./lib/marketplace-45-catalog";
import {
  assertSafeSeedTarget,
  resolveSupabaseSeedTarget,
} from "./lib/supabase-seed-safety";

const DEMO_PASSWORD = "YikeDemoSeed2026!";

function hasFlag(flag: string): boolean {
  return process.argv.includes(flag);
}

function daysFromNow(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toISOString();
}

function sampleAttributes(extra: Record<string, unknown> = {}) {
  return {
    is_demo: true,
    is_sample: true,
    seed_namespace: MARKETPLACE_45_NAMESPACE,
    demo_media: true,
    sample_disclaimer:
      "Sample listing for development QA — not a genuine customer transaction.",
    ...extra,
  };
}

function boostFields(boosted: boolean) {
  if (!boosted) {
    return {
      is_boosted: false,
      boosted_until: null as string | null,
      boost_score: 0,
      sponsored_status: "none" as const,
      boost_level: 0,
      boost_priority: 0,
    };
  }
  return {
    is_boosted: true,
    boosted_until: daysFromNow(21),
    boost_score: 40,
    sponsored_status: "boosted" as const,
    boost_level: 1,
    boost_priority: 8,
  };
}

function propertyRow(p: Seed45Property) {
  const boost = boostFields(p.boosted);
  return {
    id: p.id,
    slug: p.slug,
    agent_id: p.sellerId,
    asset_type: "PROPERTY",
    title: p.title,
    description: p.description,
    listing_type: p.listing_type,
    property_type: p.property_type,
    bedrooms: p.bedrooms,
    bathrooms: p.bathrooms,
    toilets: p.bathrooms,
    price: p.price,
    payment_period: p.payment_period,
    state: p.loc.state,
    city: p.loc.city,
    area: p.loc.area,
    address_hint: null,
    landmark: null,
    media_urls: p.images,
    video_url: null,
    status: "approved",
    is_featured: p.boosted,
    featured_until: p.boosted ? daysFromNow(21) : null,
    is_verified_listing: false,
    views_count: 12,
    contact_clicks: 0,
    expires_at: daysFromNow(120),
    published_at: new Date().toISOString(),
    availability_status: "available",
    attributes: sampleAttributes({
      lat: p.loc.lat,
      lng: p.loc.lng,
      vertical: "property",
    }),
    extras: {},
    financing_available: false,
    ...boost,
  };
}

function vehicleRow(v: Seed45Vehicle) {
  const boost = boostFields(v.boosted);
  return {
    id: v.id,
    slug: v.slug,
    agent_id: v.sellerId,
    asset_type: "VEHICLE",
    title: v.title,
    description: v.description,
    listing_type: "sale",
    property_type: null,
    bedrooms: 0,
    bathrooms: 0,
    toilets: 0,
    price: v.price,
    payment_period: "total",
    state: v.loc.state,
    city: v.loc.city,
    area: v.loc.area,
    media_urls: v.images,
    status: "approved",
    is_featured: v.boosted,
    featured_until: v.boosted ? daysFromNow(21) : null,
    is_verified_listing: false,
    views_count: 10,
    contact_clicks: 0,
    expires_at: daysFromNow(120),
    published_at: new Date().toISOString(),
    availability_status: "available",
    auto_category: v.auto_category,
    make: v.make,
    model: v.model,
    year: v.year,
    transmission: v.transmission,
    fuel_type: v.fuel_type,
    mileage: v.mileage,
    vehicle_condition: v.vehicle_condition,
    attributes: sampleAttributes({ vertical: "vehicle" }),
    extras: {},
    financing_available: false,
    ...boost,
  };
}

function electronicsRow(e: Seed45Electronics) {
  const boost = boostFields(e.boosted);
  return {
    id: e.id,
    slug: e.slug,
    agent_id: e.sellerId,
    asset_type: "ELECTRONICS",
    title: e.title,
    description: e.description,
    listing_type: "sale",
    property_type: e.product_category,
    bedrooms: 0,
    bathrooms: 0,
    toilets: 0,
    price: e.price,
    payment_period: "total",
    state: e.loc.state,
    city: e.loc.city,
    area: e.loc.area,
    media_urls: e.images,
    status: "approved",
    condition: e.item_condition,
    make: e.brand,
    model: e.model,
    is_featured: e.boosted,
    featured_until: e.boosted ? daysFromNow(21) : null,
    is_verified_listing: false,
    views_count: 8,
    contact_clicks: 0,
    expires_at: daysFromNow(120),
    published_at: new Date().toISOString(),
    availability_status: "available",
    attributes: sampleAttributes({
      vertical: "electronics",
      product_category: e.product_category,
      brand: e.brand,
      model: e.model,
      warranty: e.warranty,
    }),
    extras: {},
    financing_available: false,
    ...boost,
  };
}

async function ensureSeller(admin: SupabaseClient, seller: (typeof SEED_45_SELLERS)[number]) {
  const { data: existing } = await admin.auth.admin.getUserById(seller.id);
  if (!existing?.user) {
    const { error } = await admin.auth.admin.createUser({
      id: seller.id,
      email: seller.email,
      password: DEMO_PASSWORD,
      email_confirm: true,
      user_metadata: {
        full_name: seller.full_name,
        phone: seller.phone,
        role: "agent",
        is_demo: true,
        seed_namespace: MARKETPLACE_45_NAMESPACE,
      },
    });
    if (error && !/already|exists/i.test(error.message)) {
      throw new Error(`createUser ${seller.email}: ${error.message}`);
    }
  }

  const { error: profileError } = await admin.from("profiles").upsert(
    {
      id: seller.id,
      full_name: seller.full_name,
      email: seller.email,
      phone: seller.phone,
      whatsapp: seller.phone,
      role: "agent_verified",
      account_type: seller.account_type,
      agent_type: seller.agent_type,
      verification_status: "approved",
      verified_badge: false,
      is_verified_agent: false,
      trust_score: 70,
      phone_verified: true,
      email_verified: true,
      listing_limit: 50,
      listing_limit_reason: "seed:marketplace-45",
      subscription_plan_code: "developer",
    },
    { onConflict: "id" },
  );
  if (profileError) {
    throw new Error(`profile upsert ${seller.email}: ${profileError.message}`);
  }
}

async function upsertCatalog(admin: SupabaseClient) {
  const catalog = buildMarketplace45Catalog();
  const rows = [
    ...catalog.properties.map(propertyRow),
    ...catalog.vehicles.map(vehicleRow),
    ...catalog.electronics.map(electronicsRow),
  ];
  const { error } = await admin.from("properties").upsert(rows, { onConflict: "id" });
  if (error) throw new Error(`properties upsert: ${error.message}`);
  return { rows: rows.length, catalog };
}

async function validate(admin: SupabaseClient) {
  const catalog = buildMarketplace45Catalog();
  const ids = [
    ...catalog.properties.map((r) => r.id),
    ...catalog.vehicles.map((r) => r.id),
    ...catalog.electronics.map((r) => r.id),
  ];
  const now = new Date().toISOString();

  const { data, error } = await admin
    .from("properties")
    .select("id, asset_type, status, expires_at, city, attributes")
    .in("id", ids);
  if (error) throw new Error(error.message);

  const rows = data ?? [];
  const active = rows.filter((r) => r.status === "approved" && r.expires_at > now);
  const byType = {
    PROPERTY: active.filter((r) => r.asset_type === "PROPERTY").length,
    VEHICLE: active.filter((r) => r.asset_type === "VEHICLE").length,
    ELECTRONICS: active.filter((r) => r.asset_type === "ELECTRONICS").length,
  };

  return {
    found: rows.length,
    active: active.length,
    byType,
    cities: [...new Set(active.map((r) => r.city))],
  };
}

async function purge(admin: SupabaseClient) {
  const catalog = buildMarketplace45Catalog();
  const ids = [
    ...catalog.properties.map((r) => r.id),
    ...catalog.vehicles.map((r) => r.id),
    ...catalog.electronics.map((r) => r.id),
  ];
  const { error, count } = await admin.from("properties").delete({ count: "exact" }).in("id", ids);
  if (error) throw new Error(error.message);
  console.log(`Purged ${count ?? 0} rows from marketplace-45 stable IDs.`);
}

async function main() {
  const dryRun = hasFlag("--dry-run");
  const validateOnly = hasFlag("--validate-only");
  const purgeFlag = hasFlag("--purge");

  const counts = catalogCounts();
  console.log("Yike marketplace-45 seed");
  console.log(`Namespace: ${MARKETPLACE_45_NAMESPACE}`);
  console.log(
    `Plan: ${counts.properties} properties, ${counts.vehicles} vehicles, ${counts.electronics} electronics (${counts.total} total)`,
  );

  const { url, key, ref } = resolveSupabaseSeedTarget();
  try {
    assertSafeSeedTarget(ref, { dryRun });
  } catch (err) {
    console.error(`\n${err instanceof Error ? err.message : String(err)}`);
    process.exit(2);
  }

  if (dryRun) {
    console.log("\nDry-run OK — no database writes.");
    if (!url || !key) {
      console.log("Set SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in .env.local (sandbox recommended).");
    }
    return;
  }

  if (!url || !key) {
    console.error("\nMissing SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.");
    process.exit(1);
  }

  const admin = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  if (purgeFlag) {
    await purge(admin);
    return;
  }

  if (validateOnly) {
    const report = await validate(admin);
    console.log("\nValidation:", JSON.stringify(report, null, 2));
    return;
  }

  console.log("\nUpserting sellers…");
  for (const seller of SEED_45_SELLERS) {
    await ensureSeller(admin, seller);
    console.log(`  ✓ ${seller.full_name}`);
  }

  console.log("Upserting 45 listings…");
  const { rows, catalog } = await upsertCatalog(admin);
  console.log(`  ✓ ${rows} rows upserted`);

  const report = await validate(admin);
  console.log("\nPost-seed validation:", JSON.stringify(report, null, 2));
  console.log(`Project ref: ${ref}`);
  console.log(
    `Sample cities: ${[...new Set(catalog.properties.map((p) => p.loc.city))].join(", ")}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});