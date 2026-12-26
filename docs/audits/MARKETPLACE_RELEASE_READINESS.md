# Marketplace release readiness — Batch 12

**Date:** 2025-12-26 · Local audit; **not** production certification.

## Severity legend

- **Critical** — security, privacy, data corruption, or broken core transaction
- **High** — major buyer/seller journey failure
- **Medium** — usability, reliability, performance
- **Low** — polish

## Security and privacy

| Sev | ID | Finding | Evidence | Fix | Staging / migration |
| --- | --- | --- | --- | --- | --- |
| High | S-01 | `POST /api/listing-leads/capture` accepted arbitrary `sellerId` vs `listingId` | Open API, service-role insert | **Fixed:** `listingBelongsToSeller` before capture | None |
| Medium | S-02 | Buyer enquiry GET uses service-role fallback | `enquiries/route.ts` | **Mitigated:** `listBuyerMessageEnquiries` always `.eq(lead_user_id, uid)` | Apply buyer RLS + retest |
| Medium | S-03 | Seller leads use service-role with explicit `seller_id` filter | `listing-leads/service.ts` | **Acceptable** with seller auth + `canListProperties` on routes | Staging JWT tests |
| Low | S-04 | `listing_leads` buyer RLS not on production | Migration pending | Policy SQL reviewed | **Apply** `20261226180000_*` on staging only |
| Low | S-05 | Favorites scoped by RLS + session user | `favorites/route.ts` | No change | — |

**Service-role inventory (marketplace):** `enquiries` POST/GET, `agent/listing-leads` GET/PATCH, `listing-leads/respond`, `listing-leads/capture`, `agent/page` metrics — all require session auth and explicit ID scope in code paths audited above.

**Staging RLS procedure:** `scripts/staging-verify-enquiry-rls.sql` + `docs/engineering/ENQUIRY_TESTING.md`.

## Trust and claims

See `docs/audits/TRUST_AND_CLAIMS_AUDIT.md`. Residual **Medium** U-01 if Passport surfaces ship before real data.

## Vertical consistency (P4)

| Area | Property | Vehicle | Electronics | Notes |
| --- | --- | --- | --- | --- |
| Browse/search | OK | OK | Gated | `ENABLE_ELECTRONICS_MARKETPLACE` |
| Detail | OK | OK | Gated | `listingPath` used in Lex moderation |
| Seller create/edit | OK | OK | Gated | Manifest + API |
| Favorites | OK | OK | OK | `property_id` table |
| Written enquiries | OK | OK | OK | Shared APIs |
| Reports | OK | OK | Assumed OK | Same `properties` row |
| Moderation | OK | OK | Queue tab | Shared `ModerationCard` |
| SEO/canonical | OK | OK | OK | `listingPath` / `listingAbsoluteUrl` |

**Medium V-01:** Electronics not certified end-to-end until flag + staging data.

## Performance and reliability (P5)

| Sev | ID | Finding | Proposed fix |
| --- | --- | --- | --- |
| Medium | P-01 | Seller leads query up to `historyLimit` (plan-based) | Already capped; monitor on staging |
| Medium | P-02 | Dashboard aggregates on agent home via admin client | Single seller scope; acceptable |
| Low | P-03 | Demo listings merged in some empty searches | By design when DB empty; labelled demo |
| Low | P-04 | Notification insert failure after enquiry reply | Persist succeeds; `notificationDelivered` flag |

No unbounded pagination fixes required in this batch.

## Readiness decisions (not production-ready declarations)

| Area | Ready? | Rationale |
| --- | --- | --- |
| 1. Property marketplace | **No** | Staging E2E + RLS migration + trust audit follow-ups |
| 2. Vehicle marketplace | **No** | Passport/vehicles launch gates; same enquiry/RLS deps |
| 3. Electronics marketplace | **No** | Feature flag; workflow not certified |
| 4. Seller operations | **No** | Metrics honest; lead capture fix needs deploy + staging |
| 5. Lex moderation | **No** | Shared stack OK locally; needs staging smoke on electronics |
| 6. Enquiry lifecycle | **No** | Buyer RLS not applied; authenticated journey only mocked/staging-skipped |
| 7. Monetisation | **No** | PG integration tests skipped without `YIKE_PG_TEST_URL` |

## Test evidence (batch 12)

Run locally: lint (0 errors), typecheck, build, unit regressions, mocked security tests, Playwright enquiry + public (staging enquiry spec skipped).

Mocked tests do **not** certify Postgres RLS.