# Yike continuous development backlog

Two tracks — do not confuse “done locally” with “certified on staging”.

## A. Executable locally (active)

| Priority | Item | Status |
|----------|------|--------|
| P0 | Search SQL discoverability + pagination tests | Done (batches 4–6) |
| P0 | Favorites `/api/favorites` + tests | Done |
| P0 | Reports API 503/409 + moderation PATCH audit | Done |
| P0 | Lead `leadPersisted` — no false “delivered” | Done |
| P0 | Seller enquiry dashboard error states | Done (this batch) |
| P1 | Listing-leads API `tryCreateAdminClient` | Done (this batch) |
| P1 | Electronics vertical visibility + nav | Done master alignment — local default on; prod `ENABLE_ELECTRONICS_MARKETPLACE=true` |
| P1 | Written enquiry lifecycle (buyer + seller + notifications) | Done batch 9 |
| P1 | Staging certification scripts | Done — run when env exists |
| P2 | Lex UI audit (KPI density, permissions copy) | Queued |
| P2 | Saved searches / alerts (schema + API) | Queued |
| P2 | RLS policy documentation sweep | Queued |

## B. External / staging blockers

| Item | Owner action | Ready when |
|------|--------------|------------|
| Isolated Supabase staging project | Founder creates project | `.env.staging.local` + `staging:env-check` exit 0 |
| Apply migrations (monetisation, discovery, abuse guard) | DBA/founder on staging only | `staging-apply-migrations.mjs` |
| Full Playwright buyer/seller/mod journeys | Staging env + seed | `staging:certify` 0 failures, 0 critical skips |
| Monetisation PG integration tests | `YIKE_PG_TEST_URL` on migrated DB | `test:monetization-policy` PG suite green |
| Multi-instance rate limit proof | `api_abuse_events` on staging + 2 app instances | Load test script TBD |
| Sendchamp email/SMS smoke | Staging keys | `notifications:test` |
| Payment webhooks / Paystack staging | Dashboard + secrets | Webhook replay tests |

See also: `STAGING_PROJECT_SETUP.md`, `docs/certification/STAGING_CERTIFICATION_REPORT.md`.