#!/usr/bin/env node
/**
 * Validates Batch 7 migration bundle (read-only). Does not connect to any database.
 */
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const migrationsDir = join(root, "supabase/migrations");

const BATCH7 = [
  {
    file: "20261226120000_public_discovery_indexes.sql",
    purpose: "Public discovery partial indexes",
    dependsOn: ["properties table", "prior baseline migrations"],
    rollback: [
      "DROP INDEX IF EXISTS properties_public_discovery_idx;",
      "DROP INDEX IF EXISTS properties_student_hub_idx;",
      "DROP INDEX IF EXISTS properties_affordable_rent_idx;",
    ],
  },
  {
    file: "20261226140000_api_abuse_guard.sql",
    purpose: "api_abuse_events for shared rate limiting",
    dependsOn: [],
    rollback: ["DROP TABLE IF EXISTS public.api_abuse_events;"],
  },
  {
    file: "20261225120000_marketplace_monetization_policy.sql",
    purpose: "marketplace_monetization_policy + capacity triggers",
    dependsOn: ["properties", "profiles"],
    rollback: [
      "-- Manual: drop triggers/functions created in file; do not run on production without runbook",
    ],
  },
  {
    file: "20261225140000_monetization_reconcile_and_resolver_parity.sql",
    purpose: "Reconciliation + resolver parity with policy",
    dependsOn: ["20261225120000_marketplace_monetization_policy.sql"],
    rollback: [
      "-- Revert functions to prior definitions from migration history; staging-only rollback",
    ],
  },
];

const results = [];
let ok = true;

for (const m of BATCH7) {
  const path = join(migrationsDir, m.file);
  const exists = existsSync(path);
  if (!exists) {
    ok = false;
    results.push({ ...m, status: "MISSING" });
    continue;
  }
  const sql = readFileSync(path, "utf8");
  const checks = {
    hasCreate: /CREATE\s+(TABLE|INDEX|OR\s+REPLACE\s+FUNCTION)/i.test(sql),
    idempotent: /IF NOT EXISTS/i.test(sql),
    rls: /ROW LEVEL SECURITY/i.test(sql),
    securityDefiner: /SECURITY DEFINER/i.test(sql),
  };
  results.push({
    ...m,
    status: "OK",
    bytes: sql.length,
    lineCount: sql.split("\n").length,
    checks,
  });
}

const applyOrder = [
  "20261225120000_marketplace_monetization_policy.sql",
  "20261225140000_monetization_reconcile_and_resolver_parity.sql",
  "20261226120000_public_discovery_indexes.sql",
  "20261226140000_api_abuse_guard.sql",
];

console.log(
  JSON.stringify(
    {
      ok,
      applyOrder,
      migrations: results,
      note: "Apply only via staging SQL editor or `YIKE_STAGING_DATABASE_URL` + scripts/staging-apply-migrations.mjs with non-production ref guard.",
    },
    null,
    2
  )
);

process.exit(ok ? 0 : 1);