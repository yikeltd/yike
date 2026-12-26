#!/usr/bin/env node
/**
 * Staging certification orchestrator — writes docs/certification/STAGING_CERTIFICATION_REPORT.md
 */
import { execSync, spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "docs/certification");
const reportPath = join(outDir, "STAGING_CERTIFICATION_REPORT.md");

function run(cmd, opts = {}) {
  try {
    const out = execSync(cmd, {
      cwd: root,
      encoding: "utf8",
      stdio: ["pipe", "pipe", "pipe"],
      ...opts,
    });
    return { ok: true, out };
  } catch (e) {
    return { ok: false, out: e.stdout ?? "", err: e.stderr ?? e.message };
  }
}

mkdirSync(outDir, { recursive: true });

const envCheck = run("node scripts/staging-env-check.mjs");
let envJson = {};
try {
  envJson = JSON.parse(envCheck.out || envCheck.err || "{}");
} catch {
  envJson = { parseError: true };
}

const migValidate = run("node scripts/validate-staging-migrations.mjs");

const unitSuites = [
  "npm run typecheck",
  "npm run test:listing-reports",
  "npm run test:moderation-thresholds",
  "npm run test:favorites",
  "npm run test:marketplace-pagination",
  "npm run test:monetization-policy",
  "npm run test:listing-engine",
];

const unitResults = unitSuites.map((cmd) => ({ cmd, ...run(cmd) }));

let migrationsApplied = [];
if (envJson.stagingConfigured && process.env.YIKE_STAGING_CERTIFY_APPLY === "1") {
  const apply = run("node scripts/staging-apply-migrations.mjs");
  if (apply.ok) {
    try {
      migrationsApplied = JSON.parse(apply.out).applied ?? [];
    } catch {
      migrationsApplied = ["(apply ran; parse manually)"];
    }
  }
} else {
  migrationsApplied = ["NOT APPLIED — staging not configured or YIKE_STAGING_CERTIFY_APPLY≠1"];
}

let seedOk = false;
if (envJson.checks?.serviceRolePresent && !envJson.checks?.stagingRefIsProduction) {
  const seed = run("node scripts/staging-seed-certification.mjs");
  seedOk = seed.ok;
}

const baseUrl = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000";
const pw = spawnSync(
  "npx",
  [
    "playwright",
    "test",
    "e2e/marketplace-public-journeys.spec.ts",
    "e2e/marketplace-operations.spec.ts",
    "e2e/staging-certification.spec.ts",
    "e2e/auth-security.spec.ts",
  ],
  {
    cwd: root,
    encoding: "utf8",
    env: {
      ...process.env,
      PLAYWRIGHT_BASE_URL: baseUrl,
      PLAYWRIGHT_SKIP_SERVER: "1",
    },
  }
);

const playwrightOk = pw.status === 0;
const playwrightOut = `${pw.stdout}\n${pw.stderr}`;

const skippedMatch = playwrightOut.match(/(\d+)\s+skipped/);
const passedMatch = playwrightOut.match(/(\d+)\s+passed/);
const failedMatch = playwrightOut.match(/(\d+)\s+failed/);

const stagingReady = Boolean(envJson.stagingConfigured);
const productionBlocker = envJson.productionRefDetected || envJson.checks?.stagingRefIsProduction;

const md = `# Staging certification report (Batch 7)

Generated: ${new Date().toISOString()} (UTC)

## Executive summary

| Item | Status |
|------|--------|
| Staging Supabase configured on runner | **${stagingReady ? "YES" : "NO"}** |
| Production ref blocked | ${productionBlocker ? "**BLOCKED (correct)**" : "Not detected on runner"} |
| Migrations applied to staging DB | **${migrationsApplied.join(", ")}** |
| Synthetic seed executed | **${seedOk ? "YES" : "NO / skipped"}** |
| Playwright (this run) | **${passedMatch?.[1] ?? "?"} passed**, **${failedMatch?.[1] ?? "0"} failed**, **${skippedMatch?.[1] ?? "?"} skipped** |
| Production readiness | **NOT CERTIFIED** until staging suite runs with 0 failures and critical journeys not skipped |

## Staging environment probe

\`\`\`json
${JSON.stringify(envJson, null, 2)}
\`\`\`

Setup guide: [STAGING_PROJECT_SETUP.md](../engineering/STAGING_PROJECT_SETUP.md)

## Migration validation (read-only)

\`\`\`
${migValidate.ok ? migValidate.out : migValidate.err}
\`\`\`

**Apply order:** monetisation policy → reconcile → discovery indexes → api abuse guard.

## Unit / integration tests (local)

${unitResults
  .map((r) => `- \`${r.cmd}\`: ${r.ok ? "PASS" : "FAIL"}`)
  .join("\n")}

## Playwright output (excerpt)

\`\`\`
${playwrightOut.slice(-4000)}
\`\`\`

## Certification journeys

| Area | Staging verified this run |
|------|---------------------------|
| Buyer auth/search/save/report/contact | ${stagingReady ? "Run attempted" : "**SKIPPED — no staging env**"} |
| Seller create/upload/capacity | **SKIPPED — requires staging** |
| Moderator reports/hide/restore/audit | **SKIPPED — requires staging + admin PIN** |
| Monetisation growth/monetised phases | **SKIPPED — requires YIKE_PG_TEST_URL on migrated staging** |
| Shared rate limit (api_abuse_events) | **SKIPPED — requires migration on staging + dual-instance test** |

## Production blockers

1. No isolated staging project wired on this certification runner.
2. Batch 7 migrations not applied to a verified non-production database.
3. Authenticated marketplace Playwright journeys not executed end-to-end.
4. Monetisation cron/reconciliation not exercised against staging policy row.
5. Email/SMS notifications not smoke-tested against staging Sendchamp keys.

## Security / ops risks (unchanged)

- npm audit dev-chain issues remain after zod 4.6.6.
- Rate limiter falls back to per-instance memory until \`api_abuse_events\` exists on target DB.

## Next steps

1. Founder creates staging Supabase project (see STAGING_PROJECT_SETUP.md).
2. Copy \`STAGING_ENV_TEMPLATE.env.example\` → \`.env.staging.local\`.
3. \`supabase db push\` or \`staging-apply-migrations.mjs\` on staging only.
4. \`node scripts/staging-seed-certification.mjs\`
5. Re-run \`node scripts/staging-certify.mjs\` with app on \`PLAYWRIGHT_BASE_URL\`.
`;

writeFileSync(reportPath, md);
console.log("Wrote", reportPath);
const certified = stagingReady && playwrightOk && !failedMatch?.[1]?.match(/[1-9]/);
process.exit(certified ? 0 : 2);