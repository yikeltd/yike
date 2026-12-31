# Yike — Product Quality Audit (living)

**Repository:** `~/Documents/Yike`  
**Audit started:** 2025-12-25 (Africa/Lagos)  
**Baseline commit:** `53bb79cf` on `main` (+ local monetisation work uncommitted)  
**Method:** Code-path review, automated tests, prior launch audits cross-read (`docs/audit/PRODUCT_EXPERIENCE_AUDIT.md`). Browser E2E on live Supabase not run in this pass (no prod DB / credentials policy).

---

## Executive verdict

Yike has strong platform bones (listing engine, Lex, trust, media pipeline) but **seller publish paths were critically fragmented**: primary “Sell” routes either **failed inserts** or **faked success** without persisting listings. That is a **P0 trust and revenue blocker**.

Monetisation policy work exists locally but is **not production-ready** until migrations, Postgres integration tests, cron reconciliation, and every create path are verified in a migrated environment.

---

## Journey scorecard (implementation truth)

| Journey | Status | Notes |
|--------|--------|--------|
| Guest homepage / discovery | 🟢 | Demo banner when fixtures; dealer row only when real inventory-backed dealers exist |
| Property search & filters | 🟢 | Discoverability + featured_until in SQL; student/affordable hub SQL; location refinement batched only when geo filters set |
| Staging marketplace certification | 🔴 | No staging env on agent VM — see `docs/certification/STAGING_CERTIFICATION_REPORT.md` |
| Vehicle search & filters | 🟢 | DB pagination page size 24; filters/sort in URL |
| Listing detail (property) | 🟢 | Moderated publish path; contact/WhatsApp patterns established |
| Listing detail (vehicle) | 🟢 | Inspection/history only with `extras` flags; seller-provided VIN labeled honestly |
| Registration / login / recovery | 🟡 | Server auth routes exist; session boot flicker noted in prior audit |
| Seller choose / create listing | 🟢 **after batch 1** | Routed to `ListingEngine` + `/api/agent/*\/create` |
| Listing edit | 🟢 | Already used `ListingEngine` |
| Saved listings | 🟢 | `/api/favorites` for toggle, merge, boot cache; guests stay local until login |
| Enquiries / WhatsApp | 🟢 | Lead tracking APIs present |
| Verification / moderation | 🟢 | Lex + triggers; status `pending` not `pending_review` on listings |
| Subscriptions / monetisation | 🟡 | Policy implemented locally; not deployed / PG-tested |
| Escrow (public) | 🟢 **gated** | `notFound` when launch flag off (mock UI no longer public) |
| Electronics vertical | 🟡 | Registry `reserved`; links now avoid dead `/electronics` create href |
| Lex admin | 🟢 | Broad console; orphan `agent-actions` client mutations remain unused hazard |
| Mobile / a11y / SEO | 🟡 | Retina assets; full a11y pass not run this batch |

---

## P0 findings (critical)

| ID | Finding | Location | Batch 1 |
|----|---------|----------|---------|
| P0-1 | Client `properties.insert` with invalid `status: "pending_review"` | ~~`smart-seller-flow.tsx`~~ | **Removed** — component deleted |
| P0-2 | Rent `payment_period: "year"` vs DB `yearly` | ~~`smart-seller-flow.tsx`~~ | **Removed** |
| P0-3 | Publish errors swallowed; false “under review” UI | ~~`smart-seller-flow.tsx`~~ | **Removed** |
| P0-4 | Universal wizard fake publish (timeout only) | ~~`universal-listing-wizard.tsx`~~ | **Removed** |
| P0-5 | Create flows bypass server gates (capacity, WhatsApp, trust) | Client insert vs `api/agent/listings/create` | **Fixed** — create uses APIs |
| P0-6 | Public escrow mock deals | `escrow/[id]/page.tsx` | **Gated** behind `isLaunchFeatureVisible("escrow")` |

---

## P1 findings (high)

| ID | Finding | Status |
|----|---------|--------|
| P1-1 | Smart search truck typo `truck text-bold` | **Fixed** |
| P1-2 | `vehicle_condition` URL param ignored on `/vehicles` | **Fixed** (`condition` + legacy alias) |
| P1-3 | `/cars` → `/vehicles` dead end when emergency off | **Fixed** → `/search` |
| P1-4 | Homepage demo listings without disclosure | **Fixed** banner when `showingDemoFixtures` |
| P1-5 | Vehicle detail invented specs (mileage, condition, colors) | **Partially fixed** — neutral “Not specified” |
| P1-6 | Vehicle results pagination >48 incorrect | **Fixed** — `queryPublicVehiclesPage` |
| P1-7 | `SmartSellerFlow` / universal wizard still in repo (hazard) | **Fixed** — deleted |
| P1-8 | Monetisation: wizard / smart-seller paths not capacity-aware | **Fixed** for `ListingEngine` routes |

---

## P2–P4 (selected)

- Staging validation for `20261226120000_public_discovery_indexes.sql` (see `docs/engineering/STAGING_DISCOVERY_INDEXES.md`)  
- Authenticated E2E blocked until `YIKE_E2E_*` staging accounts (`docs/engineering/E2E_TEST_ENV.md`)  
- Authenticated E2E: **5 tests skipped** on dev without staging env (see E2E_TEST_ENV.md)  
- `api_abuse_events` migration not applied until staging  
- npm audit: 12 dev/tooling issues after zod 4.6.6  
- **Production readiness:** NOT certified — staging E2E/monetisation/cron unverified  
- zod advisory ≥4.6.6 — assess before bump  
- RLS / storage audit (not executed this batch)  
- Design-system consolidation across verticals (P3)  
- Recommendations / intelligence stubs (P4)  

---

## Monetisation (explicit non-ready)

Do **not** treat monetisation as production-ready until:

1. Migrations `20261225120000` + `20261225140000` applied in staging  
2. `YIKE_PG_TEST_URL` integration suite green  
3. Cron `listing-operations` reconciliation verified  
4. All listing creation paths verified (including any remaining legacy UI)  

---

## References

- `docs/audit/PRODUCT_EXPERIENCE_AUDIT.md` (2026-07-30 — scores optimistic vs implementation gaps found here)  
- `docs/launch/*` — production readiness gates  
- `AGENTS.md` — MVP scope (no payments/chat/AI in product)  