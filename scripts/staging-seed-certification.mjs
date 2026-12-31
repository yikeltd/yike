#!/usr/bin/env node
/**
 * Staging certification seed — synthetic users + listings (removable namespace).
 */
import { createClient } from "@supabase/supabase-js";
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const PROD = "hlpojfurfldvcxfxhveg";
const NAMESPACE = "yike-staging-cert-v1";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const CERT_IDS = {
  propertyListing: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0001",
  vehicleListing: "cccccccc-cccc-4ccc-8ccc-cccccccc0001",
};

function loadEnvFile(name) {
  const path = join(root, name);
  if (!existsSync(path)) return {};
  const out = {};
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq < 1) continue;
    out[t.slice(0, eq).trim()] = t.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
  }
  return out;
}

const env = { ...loadEnvFile(".env.staging.local"), ...loadEnvFile(".env.e2e.local"), ...process.env };
const url = env.NEXT_PUBLIC_SUPABASE_URL ?? env.SUPABASE_URL;
const key = env.SUPABASE_SERVICE_ROLE_KEY;
const ref = url?.match(/https:\/\/([^.]+)\.supabase\.co/)?.[1];

if (!url || !key) {
  console.error("Need NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in .env.staging.local");
  process.exit(1);
}
if (ref === PROD) {
  console.error("Refusing seed on production ref");
  process.exit(1);
}

const PURGE = process.argv.includes("--purge");
const admin = createClient(url, key, { auth: { persistSession: false } });

async function findUserIdByEmail(email) {
  const { data } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  return data?.users?.find((u) => u.email?.toLowerCase() === email.toLowerCase())?.id ?? null;
}

async function ensureUser(email, password, role) {
  const existing = await findUserIdByEmail(email);
  if (!existing) {
    const { error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: email.split("@")[0], role },
    });
    if (error && !/already|exists|registered/i.test(error.message)) {
      throw new Error(`${email}: ${error.message}`);
    }
  }
  const id = (await findUserIdByEmail(email)) ?? existing;
  if (!id) throw new Error(`Could not resolve user id for ${email}`);
  await admin.from("profiles").update({ role, phone_verified: true, whatsapp_verification_status: "verified" }).eq("id", id);
  return id;
}

async function purge() {
  await admin.from("favorites").delete().in("property_id", [CERT_IDS.propertyListing, CERT_IDS.vehicleListing]);
  await admin.from("listing_reports").delete().in("property_id", [CERT_IDS.propertyListing, CERT_IDS.vehicleListing]);
  await admin.from("properties").delete().in("id", [CERT_IDS.propertyListing, CERT_IDS.vehicleListing]);
  console.log("purge complete for namespace", NAMESPACE);
}

if (PURGE) {
  await purge();
  process.exit(0);
}

const buyerEmail = env.YIKE_E2E_BUYER_EMAIL ?? "cert-buyer@staging-cert.yike.test";
const propSellerEmail = env.YIKE_E2E_SELLER_EMAIL ?? "cert-seller-prop@staging-cert.yike.test";
const vehicleSellerEmail = env.YIKE_E2E_VEHICLE_SELLER_EMAIL ?? "cert-seller-vehicle@staging-cert.yike.test";
const modEmail = env.YIKE_E2E_MOD_EMAIL ?? "cert-mod@staging-cert.yike.test";

const buyerPwd = env.YIKE_E2E_BUYER_PASSWORD ?? "YikeCertBuyer!2026";
const propSellerPwd = env.YIKE_E2E_SELLER_PASSWORD ?? "YikeCertSeller!2026";
const vehicleSellerPwd = env.YIKE_E2E_VEHICLE_SELLER_PASSWORD ?? "YikeCertVehicle!2026";
const modPwd = env.YIKE_E2E_MOD_PASSWORD ?? "YikeCertMod!2026";

const buyerId = await ensureUser(buyerEmail, buyerPwd, "user");
const propSellerId = await ensureUser(propSellerEmail, propSellerPwd, "agent");
const vehicleSellerId = await ensureUser(vehicleSellerEmail, vehicleSellerPwd, "agent");
const modId = await ensureUser(modEmail, modPwd, "admin");

const expires = new Date(Date.now() + 90 * 86_400_000).toISOString();

await admin.from("properties").upsert([
  {
    id: CERT_IDS.propertyListing,
    agent_id: propSellerId,
    title: "[CERT] 2-Bed Yaba Staging Flat",
    description: "Staging certification property listing",
    listing_type: "rent",
    property_type: "flat_2",
    bedrooms: 2,
    bathrooms: 2,
    toilets: 2,
    price: 850_000,
    payment_period: "yearly",
    state: "Lagos",
    city: "Lagos",
    area: "Yaba",
    status: "approved",
    expires_at: expires,
    asset_type: "PROPERTY",
    media_urls: ["https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800"],
    attributes: { seed_namespace: NAMESPACE, is_certification: true },
  },
  {
    id: CERT_IDS.vehicleListing,
    agent_id: vehicleSellerId,
    title: "[CERT] 2019 Toyota Camry Staging",
    description: "Staging certification vehicle",
    listing_type: "sale",
    price: 6_500_000,
    payment_period: "total",
    state: "Lagos",
    city: "Lagos",
    area: "Ikeja",
    status: "approved",
    expires_at: expires,
    asset_type: "VEHICLE",
    auto_category: "car",
    media_urls: ["https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=800"],
    attributes: { seed_namespace: NAMESPACE, is_certification: true, vertical: "vehicle" },
  },
]);

console.log(
  JSON.stringify(
    {
      ok: true,
      namespace: NAMESPACE,
      stagingRef: ref,
      userIds: { buyerId, propSellerId, vehicleSellerId, modId },
      setEnv: {
        YIKE_E2E_LISTING_ID: CERT_IDS.propertyListing,
        YIKE_E2E_VEHICLE_LISTING_ID: CERT_IDS.vehicleListing,
        YIKE_E2E_AGENT_ID: propSellerId,
        YIKE_E2E_VEHICLE_AGENT_ID: vehicleSellerId,
      },
      purge: "node scripts/staging-seed-certification.mjs --purge",
    },
    null,
    2
  )
);