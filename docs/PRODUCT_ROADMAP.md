# Yike — Product Roadmap (quality-led)

**Updated:** 2025-12-26  
**Principle:** No new infrastructure layers; ship capabilities inside existing platform (see Platform Constitution).

---

## Now — P0 correctness (in progress)

- [x] Unify seller **create** on `ListingEngine` + official APIs (`/agent/listings/choose` → property/vehicle)  
- [x] Gate public escrow mock behind launch flag  
- [x] Fix vehicle smart-search param mapping and truck body_type typo  
- [x] Remove `SmartSellerFlow` and fake `UniversalListingWizard` (deleted; routes use ListingEngine)  
- [ ] Monetisation production verification (migrations, PG tests, cron, all create paths)  
- [x] Vehicle search SQL pagination (`queryPublicVehiclesPage`, URL `page`)  
- [x] Next.js security patch (**16.5.3**) in main checkout  

## Next — P1 discovery & seller ops

- Property `/search` filter chip persistence on back-navigation  
- Empty-state recommendations (nearby cities, popular hubs)  
- Seller dashboard metrics audit (real counts only)  
- [x] Student/affordable hub SQL filters + discovery indexes migration (apply on staging)  
- Location-intent search RPC or materialized geo fields  

## Then — P2 trust & communication

- [x] Vehicle detail: inspection/history UI gated on `extras` verification flags  
- [x] Homepage: no fabricated dealer fallback  
- [x] Property hub/amenity/hotel filters: SQL + unbounded scan (no 500 cap)  
- [x] Favorites mutations → `/api/favorites` (toggle + guest merge)  
- Report listing / property request → server APIs (listing reports already on `/api/reports/listing`)  
- [x] Reports API 503/409/429 + staff moderation PATCH with audit trail  
- [x] Verification filter label “Listing verified” (SQL-aligned)  
- [x] E2E + staging index docs (`docs/engineering/E2E_TEST_ENV.md`, `STAGING_DISCOVERY_INDEXES.md`)  
- Authenticated E2E with `YIKE_E2E_*` on isolated Supabase  
- [x] `api_abuse_events` migration + shared rate limiter (apply on staging)  
- [x] E2E provision script + gated `marketplace-operations` Playwright  
- Full seller publish / upload / capacity E2E on staging  
- Lex hide/restore E2E with moderator PIN + storage state  
- [x] Staging certification toolchain (`npm run staging:certify`, setup docs)  
- Execute full certification on founder staging Supabase (`STAGING_PROJECT_SETUP.md`)  
- zod patch after regression (`>=4.6.6`)  
- Lex: ensure no client-side `profiles` mutation components ship  

## P3 — Design system & polish

- Single YDS pass: cards, forms, tables, empty/loading/error states  
- Cross-vertical listing card parity (property vs vehicle)  
- Accessibility audit (focus, contrast, live regions)  
- Performance: image sizes, route-level loading skeletons  

## P4 — Intelligence & ops

- Real marketplace activity feed (no hard-coded escrow events)  
- Seller CRM insights quality  
- SEO hub coverage audit  

---

## Explicitly out of scope (MVP)

Per product direction: in-app payments, chat product, AI features as buyer-facing SKU — use WhatsApp/contact and Lex moderation instead.