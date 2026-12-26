#!/usr/bin/env node
/**
 * Apply Batch 7 migration SQL files to STAGING ONLY (postgres URL).
 *
 * Requires:
 *   YIKE_STAGING_DATABASE_URL or YIKE_PG_TEST_URL (postgres connection string)
 *   YIKE_STAGING_PROJECT_REF or NEXT_PUBLIC_SUPABASE_URL ref != hlpojfurfldvcxfxhveg
 *   YIKE_STAGING_CERTIFY_APPLY=1
 */
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const PRODUCTION_REF = "hlpojfurfldvcxfxhveg";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const dbUrl =
  process.env.YIKE_STAGING_DATABASE_URL ??
  process.env.YIKE_PG_TEST_URL ??
  process.env.SUPABASE_DB_URL;

const urlRef =
  process.env.YIKE_STAGING_PROJECT_REF ??
  (process.env.NEXT_PUBLIC_SUPABASE_URL?.match(/https:\/\/([^.]+)\.supabase\.co/) ?? [])[1];

if (process.env.YIKE_STAGING_CERTIFY_APPLY !== "1") {
  console.error("Set YIKE_STAGING_CERTIFY_APPLY=1 to apply migrations");
  process.exit(1);
}
if (!dbUrl) {
  console.error("Missing YIKE_STAGING_DATABASE_URL or YIKE_PG_TEST_URL");
  process.exit(1);
}
if (!urlRef || urlRef === PRODUCTION_REF) {
  console.error("Refusing apply: staging project ref missing or is production");
  process.exit(1);
}

const order = [
  "20261225120000_marketplace_monetization_policy.sql",
  "20261225140000_monetization_reconcile_and_resolver_parity.sql",
  "20261226120000_public_discovery_indexes.sql",
  "20261226140000_api_abuse_guard.sql",
];

let pg;
try {
  pg = await import("pg");
} catch {
  console.error("Install devDependency pg: npm i -D pg");
  process.exit(1);
}

const client = new pg.default.Client({ connectionString: dbUrl });
await client.connect();

const applied = [];
try {
  for (const file of order) {
    const path = join(root, "supabase/migrations", file);
    if (!existsSync(path)) throw new Error(`Missing ${file}`);
    const sql = readFileSync(path, "utf8");
    await client.query(sql);
    applied.push(file);
    console.log("applied", file);
  }
} catch (e) {
  console.error("apply failed after:", applied);
  console.error(e.message);
  process.exit(1);
} finally {
  await client.end();
}

console.log(JSON.stringify({ ok: true, applied, stagingRef: urlRef }, null, 2));