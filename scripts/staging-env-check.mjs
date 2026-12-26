#!/usr/bin/env node
/**
 * Staging configuration probe — never prints secret values.
 */
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const PRODUCTION_REF = "hlpojfurfldvcxfxhveg";

function refFromUrl(url) {
  if (!url) return null;
  const m = url.trim().match(/https:\/\/([^.]+)\.supabase\.co/);
  return m?.[1] ?? null;
}

function loadEnvFile(name) {
  const path = join(root, name);
  if (!existsSync(path)) return {};
  const out = {};
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq < 1) continue;
    const k = t.slice(0, eq).trim();
    const v = t.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (v && !out[k]) out[k] = v;
  }
  return out;
}

function mergedEnv() {
  const files = [".env", ".env.local", ".env.e2e.local", ".env.staging.local"];
  const merged = { ...process.env };
  for (const f of files) Object.assign(merged, loadEnvFile(f));
  return merged;
}

const env = mergedEnv();
const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL ?? env.SUPABASE_URL ?? "";
const ref = refFromUrl(supabaseUrl);
const stagingRef = env.YIKE_E2E_STAGING_PROJECT_REF ?? env.YIKE_STAGING_PROJECT_REF ?? ref;

const report = {
  timestamp: new Date().toISOString(),
  stagingConfigured: false,
  productionRefDetected: ref === PRODUCTION_REF,
  checks: {
    supabaseUrlPresent: Boolean(supabaseUrl),
    supabaseRef: ref,
    stagingRefDeclared: stagingRef,
    stagingRefIsProduction: stagingRef === PRODUCTION_REF,
    anonKeyPresent: Boolean(env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()),
    serviceRolePresent: Boolean(env.SUPABASE_SERVICE_ROLE_KEY?.trim()),
    otpServerTokenPresent: Boolean(env.YIKE_OTP_SERVER_TOKEN?.trim()),
    stagingDbUrlPresent: Boolean(
      env.YIKE_STAGING_DATABASE_URL?.trim() ||
        env.YIKE_PG_TEST_URL?.trim() ||
        env.SUPABASE_DB_URL?.trim()
    ),
    e2eBuyer: Boolean(env.YIKE_E2E_BUYER_EMAIL?.trim() && env.YIKE_E2E_BUYER_PASSWORD?.trim()),
    e2eSeller: Boolean(env.YIKE_E2E_SELLER_EMAIL?.trim() && env.YIKE_E2E_SELLER_PASSWORD?.trim()),
    e2eModerator: Boolean(env.YIKE_E2E_MOD_EMAIL?.trim() && env.YIKE_E2E_MOD_PASSWORD?.trim()),
    e2eListingId: Boolean(env.YIKE_E2E_LISTING_ID?.trim()),
    e2eAgentId: Boolean(env.YIKE_E2E_AGENT_ID?.trim()),
    playwrightBaseUrl: env.PLAYWRIGHT_BASE_URL ?? "(default http://127.0.0.1:3001)",
  },
  envFilesFound: [".env", ".env.local", ".env.e2e.local", ".env.staging.local"].filter((f) =>
    existsSync(join(root, f))
  ),
  blockers: [],
};

if (!report.checks.supabaseUrlPresent) {
  report.blockers.push("Missing NEXT_PUBLIC_SUPABASE_URL — create .env.staging.local from docs/engineering/STAGING_ENV_TEMPLATE.env.example");
}
if (report.productionRefDetected || report.checks.stagingRefIsProduction) {
  report.blockers.push("Supabase URL/ref points at PRODUCTION — certification refuses to run");
}
if (!report.checks.serviceRolePresent) {
  report.blockers.push("Missing SUPABASE_SERVICE_ROLE_KEY (staging project)");
}
if (!report.checks.otpServerTokenPresent) {
  report.blockers.push("Missing YIKE_OTP_SERVER_TOKEN (must match staging yike_internal_config)");
}
if (!report.checks.stagingDbUrlPresent) {
  report.blockers.push("Missing YIKE_STAGING_DATABASE_URL or YIKE_PG_TEST_URL for migration apply / monetisation PG tests");
}

report.stagingConfigured =
  report.blockers.length === 0 &&
  report.checks.e2eBuyer &&
  report.checks.e2eListingId &&
  report.checks.e2eAgentId;

console.log(JSON.stringify(report, null, 2));
process.exit(report.stagingConfigured ? 0 : 2);