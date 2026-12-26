# Staging certification report (Batch 7)

Generated: 2026-12-25T23:51:32.732Z (UTC)

## Executive summary

| Item | Status |
|------|--------|
| Staging Supabase configured on runner | **NO** |
| Production ref blocked | Not detected on runner |
| Migrations applied to staging DB | **NOT APPLIED — staging not configured or YIKE_STAGING_CERTIFY_APPLY≠1** |
| Synthetic seed executed | **NO / skipped** |
| Playwright (this run) | **12 passed**, **0 failed**, **10 skipped** |
| Production readiness | **NOT CERTIFIED** until staging suite runs with 0 failures and critical journeys not skipped |

## Staging environment probe

```json
{
  "timestamp": "2026-12-25T23:51:27.362Z",
  "stagingConfigured": false,
  "productionRefDetected": false,
  "checks": {
    "supabaseUrlPresent": false,
    "supabaseRef": null,
    "stagingRefDeclared": null,
    "stagingRefIsProduction": false,
    "anonKeyPresent": false,
    "serviceRolePresent": false,
    "otpServerTokenPresent": false,
    "stagingDbUrlPresent": false,
    "e2eBuyer": false,
    "e2eSeller": false,
    "e2eModerator": false,
    "e2eListingId": false,
    "e2eAgentId": false,
    "playwrightBaseUrl": "http://127.0.0.1:3000"
  },
  "envFilesFound": [],
  "blockers": [
    "Missing NEXT_PUBLIC_SUPABASE_URL — create .env.staging.local from docs/engineering/STAGING_ENV_TEMPLATE.env.example",
    "Missing SUPABASE_SERVICE_ROLE_KEY (staging project)",
    "Missing YIKE_OTP_SERVER_TOKEN (must match staging yike_internal_config)",
    "Missing YIKE_STAGING_DATABASE_URL or YIKE_PG_TEST_URL for migration apply / monetisation PG tests"
  ]
}
```

Setup guide: [STAGING_PROJECT_SETUP.md](../engineering/STAGING_PROJECT_SETUP.md)

## Migration validation (read-only)

```
{
  "ok": true,
  "applyOrder": [
    "20261225120000_marketplace_monetization_policy.sql",
    "20261225140000_monetization_reconcile_and_resolver_parity.sql",
    "20261226120000_public_discovery_indexes.sql",
    "20261226140000_api_abuse_guard.sql"
  ],
  "migrations": [
    {
      "file": "20261226120000_public_discovery_indexes.sql",
      "purpose": "Public discovery partial indexes",
      "dependsOn": [
        "properties table",
        "prior baseline migrations"
      ],
      "rollback": [
        "DROP INDEX IF EXISTS properties_public_discovery_idx;",
        "DROP INDEX IF EXISTS properties_student_hub_idx;",
        "DROP INDEX IF EXISTS properties_affordable_rent_idx;"
      ],
      "status": "OK",
      "bytes": 822,
      "lineCount": 20,
      "checks": {
        "hasCreate": true,
        "idempotent": true,
        "rls": false,
        "securityDefiner": false
      }
    },
    {
      "file": "20261226140000_api_abuse_guard.sql",
      "purpose": "api_abuse_events for shared rate limiting",
      "dependsOn": [],
      "rollback": [
        "DROP TABLE IF EXISTS public.api_abuse_events;"
      ],
      "status": "OK",
      "bytes": 654,
      "lineCount": 16,
      "checks": {
        "hasCreate": true,
        "idempotent": true,
        "rls": true,
        "securityDefiner": false
      }
    },
    {
      "file": "20261225120000_marketplace_monetization_policy.sql",
      "purpose": "marketplace_monetization_policy + capacity triggers",
      "dependsOn": [
        "properties",
        "profiles"
      ],
      "rollback": [
        "-- Manual: drop triggers/functions created in file; do not run on production without runbook"
      ],
      "status": "OK",
      "bytes": 9519,
      "lineCount": 317,
      "checks": {
        "hasCreate": true,
        "idempotent": true,
        "rls": true,
        "securityDefiner": true
      }
    },
    {
      "file": "20261225140000_monetization_reconcile_and_resolver_parity.sql",
      "purpose": "Reconciliation + resolver parity with policy",
      "dependsOn": [
        "20261225120000_marketplace_monetization_policy.sql"
      ],
      "rollback": [
        "-- Revert functions to prior definitions from migration history; staging-only rollback"
      ],
      "status": "OK",
      "bytes": 5416,
      "lineCount": 197,
      "checks": {
        "hasCreate": true,
        "idempotent": false,
        "rls": false,
        "securityDefiner": true
      }
    }
  ],
  "note": "Apply only via staging SQL editor or `YIKE_STAGING_DATABASE_URL` + scripts/staging-apply-migrations.mjs with non-production ref guard."
}

```

**Apply order:** monetisation policy → reconcile → discovery indexes → api abuse guard.

## Unit / integration tests (local)

- `npm run typecheck`: PASS
- `npm run test:listing-reports`: PASS
- `npm run test:moderation-thresholds`: PASS
- `npm run test:favorites`: PASS
- `npm run test:marketplace-pagination`: PASS
- `npm run test:monetization-policy`: PASS
- `npm run test:listing-engine`: PASS

## Playwright output (excerpt)

```
SKIPPED: Missing NEXT_PUBLIC_SUPABASE_URL; Set YIKE_E2E_BUYER_EMAIL and YIKE_E2E_BUYER_PASSWORD; Missing SUPABASE_SERVICE_ROLE_KEY (reports/leads on app server); Set YIKE_E2E_LISTING_ID (approved listing UUID); Set YIKE_E2E_AGENT_ID (matches listing agent_id)) › logout ends session
  -   8 e2e/marketplace-operations.spec.ts:86:7 › seller journeys (SKIPPED: Missing NEXT_PUBLIC_SUPABASE_URL; Set YIKE_E2E_BUYER_EMAIL and YIKE_E2E_BUYER_PASSWORD; Set YIKE_E2E_SELLER_EMAIL and YIKE_E2E_SELLER_PASSWORD) › seller can open agent dashboard
  -   9 e2e/marketplace-operations.spec.ts:103:7 › Lex moderator (SKIPPED: Missing NEXT_PUBLIC_SUPABASE_URL; Set YIKE_E2E_MOD_EMAIL and YIKE_E2E_MOD_PASSWORD) › staff login and reports page
  ✓   2 e2e/auth-security.spec.ts:4:7 › auth security API contracts › PIN login rejects invalid payload (157ms)
  ✓  11 e2e/auth-security.spec.ts:11:7 › auth security API contracts › session unlock requires auth (11ms)
  ✓  10 e2e/marketplace-operations.spec.ts:117:7 › moderation API authorization › non-staff cannot moderate listings (183ms)
  ✓  12 e2e/auth-security.spec.ts:19:7 › auth security API contracts › PIN reset requires auth (68ms)
  ✓  13 e2e/marketplace-operations.spec.ts:125:7 › moderation API authorization › non-staff cannot resolve reports (66ms)
  -  15 e2e/staging-certification.spec.ts:10:7 › staging certification (SKIPPED: Missing NEXT_PUBLIC_SUPABASE_URL; Set YIKE_E2E_BUYER_EMAIL and YIKE_E2E_BUYER_PASSWORD; Missing SUPABASE_SERVICE_ROLE_KEY (reports/leads on app server); Set YIKE_E2E_LISTING_ID (approved listing UUID); Set YIKE_E2E_AGENT_ID (matches listing agent_id)) › buyer: search, open listing, favorite, report, contact
  -  16 e2e/staging-certification.spec.ts:57:7 › moderator certification (SKIPPED: Missing NEXT_PUBLIC_SUPABASE_URL; Set YIKE_E2E_MOD_EMAIL and YIKE_E2E_MOD_PASSWORD) › moderator: login and open reports
  -  17 e2e/staging-certification.spec.ts:69:7 › moderator certification (SKIPPED: Missing NEXT_PUBLIC_SUPABASE_URL; Set YIKE_E2E_MOD_EMAIL and YIKE_E2E_MOD_PASSWORD) › moderator: hide and restore listing via API
  ✓  14 e2e/auth-security.spec.ts:26:7 › auth security API contracts › sensitive confirm requires auth (49ms)
  ✓  18 e2e/auth-security.spec.ts:33:7 › auth security API contracts › bank change requires auth and step-up (89ms)
  ✓  19 e2e/auth-security.spec.ts:40:7 › auth security API contracts › env health is staff-only (62ms)
  ✓   1 e2e/marketplace-public-journeys.spec.ts:4:7 › buyer discovery (public) › homepage → search → filter query → listing detail shell (789ms)
  ✓  20 e2e/marketplace-public-journeys.spec.ts:23:7 › buyer discovery (public) › favorites API rejects unauthenticated toggle (26ms)
  ✓  21 e2e/marketplace-public-journeys.spec.ts:30:7 › buyer discovery (public) › listing report API validates payload (6ms)
  ✓  22 e2e/marketplace-public-journeys.spec.ts:37:7 › seller entry (public) › choose listing category requires auth redirect or chooser UI (208ms)

  10 skipped
  12 passed (1.7s)

(node:15048) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:15049) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:15050) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:15049) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:15048) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:15050) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)

```

## Certification journeys

| Area | Staging verified this run |
|------|---------------------------|
| Buyer auth/search/save/report/contact | **SKIPPED — no staging env** |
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
- Rate limiter falls back to per-instance memory until `api_abuse_events` exists on target DB.

## Next steps

1. Founder creates staging Supabase project (see STAGING_PROJECT_SETUP.md).
2. Copy `STAGING_ENV_TEMPLATE.env.example` → `.env.staging.local`.
3. `supabase db push` or `staging-apply-migrations.mjs` on staging only.
4. `node scripts/staging-seed-certification.mjs`
5. Re-run `node scripts/staging-certify.mjs` with app on `PLAYWRIGHT_BASE_URL`.
