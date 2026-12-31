# Yike.ng — Developer Handover

Accurate to the repository at handover time. Read product direction in `.cursor/rules/yike-product-direction.mdc` and platform constitution in `docs/architecture/PLATFORM_CONSTITUTION.md` before extending the system.

## 1. Product vision

Yike is the **Stankings Marketplace Platform**: one unified product with **three structurally separated verticals** — **Vehicles**, **Properties**, and **Electronics**. Buyers discover listings per vertical; sellers create listings per vertical; Lex staff moderate across verticals with filters. Shared identity, trust evidence, enquiries, favourites, notifications, and monetisation policy apply once per account — verticals do not merge into one mixed feed.

Deferred ecosystem capabilities (Passport UI, wallet, escrow, payments UI beyond policy hooks, etc.) stay behind launch-mode flags — see `src/lib/launch-mode/index.ts`.

## 2. Vertical architecture

| Vertical | `asset_type` | Public hub | Create | Registry id |
|----------|--------------|------------|--------|-------------|
| Property | `PROPERTY` | `/search`, intent routes (`/buy`, `/rent`, …) | `/agent/listings/property` | `property` |
| Vehicles | `VEHICLE` | `/vehicles` | `/agent/listings/vehicle` | `vehicle` |
| Electronics | `ELECTRONICS` | `/electronics` | `/agent/listings/electronics` | `electronics` |

Single source of truth: `src/lib/marketplace/verticals.ts`. Public alias: `/gadgets` → `/electronics` (`next.config.ts`).

**Visibility flags**

- Vehicles: always on unless `ENABLE_VEHICLE_MARKETPLACE_EMERGENCY_OFF=true`.
- Electronics: on in local/non-production by default; production requires `ENABLE_ELECTRONICS_MARKETPLACE=true`; force off anywhere with `ENABLE_ELECTRONICS_MARKETPLACE=false`.
- Other deferred surfaces: `YIKE_LAUNCH_MODE` + per-feature `ENABLE_*` keys in `launch-mode/index.ts`.

Use `isLaunchFeatureVisible()` — not ad-hoc env reads — for UI and route guards.

## 3. Shared vs vertical-specific

**Shared**

- Supabase Auth + `profiles`
- Listing enquiries (`listing_leads`, APIs under `src/app/api/enquiries/`)
- Favourites, saved searches (where implemented)
- Media pipeline `src/lib/media/`, upload API
- Reporting, rate limits, notifications
- Lex admin `/lex/*`
- Monetisation counters and policy (`src/lib/monetization/`, audits in `docs/audits/MONETISATION_MARKETPLACE_UX.md`)
- Trust passport evidence model (`docs/audits/TRUST_PASSPORT_EVIDENCE_MODEL.md`) — do not invent scores or fake verification

**Vertical-specific**

- Discovery queries: `src/lib/marketplace/listings.ts`, property/vehicle/electronics filters
- Forms: property listing engine, `vehicle-listing-form`, electronics create flows under `src/app/agent/listings/electronics/`
- SEO hubs and sitemap segments (`src/lib/seo/`)

## 4. Technology stack

- **Next.js** App Router, TypeScript, Tailwind (`src/app/`, `src/components/`)
- **Supabase** — Postgres, Auth, Storage, RLS (`supabase/migrations/`)
- **Coolify (Hetzner)** — production deploy from `main` (see `docs/engineering/DEPLOYMENT_STANDARD.md`)
- **Tests** — `tsx --test` unit suites, Playwright `e2e/`

## 5. Repository structure (high level)

```
src/app/          # Routes (public verticals, agent, lex, api)
src/components/   # UI by domain (home, marketplace, agent, layout, …)
src/lib/          # Business logic (marketplace, launch-mode, enquiries, seo, …)
supabase/         # Migrations (apply only new files on each environment)
docs/             # Architecture, audits, engineering standards
e2e/              # Playwright journeys
scripts/          # Ops, seed, staging certify
```

## 6. Local setup

```bash
npm install
cp .env.example .env.local   # Supabase URL + anon key; optional flags
npm run dev                  # http://localhost:3000
```

Electronics browse/create works locally without extra env unless you set `ENABLE_ELECTRONICS_MARKETPLACE=false`.

Optional: link Supabase CLI — `npm run supabase:link` (production ref documented in root `AGENTS.md` / README).

## 7. Environment variables

See `.env.example`. Critical groups:

- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` — server only; never expose to client
- `APP_ENV` — drives production detection with `NODE_ENV` (`src/lib/env.ts`)
- `ENABLE_ELECTRONICS_MARKETPLACE`, `ENABLE_VEHICLE_MARKETPLACE_EMERGENCY_OFF`
- `YIKE_LAUNCH_MODE` — strict deferred-feature hiding in production posture

## 8. Feature flags

Implemented in `src/lib/launch-mode/index.ts`. Lex health can consume `getLaunchFeatureSnapshot()`.

## 9. Supabase

- Migrations in `supabase/migrations/` — **apply only migrations not yet on the target project**
- Check: `npm run db:status` (requires link)
- Apply locally/staging: `npm run db:push` per team process; **do not apply unapproved migrations to production** without founder sign-off

## 10. Database schema and migrations

Universal listing foundation uses `properties` table with `asset_type` (`PROPERTY` | `VEHICLE` | `ELECTRONICS`) and vertical-specific JSON/spec fields.

**Pending handover migration (not applied on production during alignment):**

| File | Purpose |
|------|---------|
| `20261226180000_listing_enquiry_buyer_access.sql` | Buyer SELECT on own `listing_leads` rows (RLS) |

Full ordered register: `docs/engineering/MIGRATION_REGISTER.md`.

## 11. Authentication and authorization

- Supabase session via `@supabase/ssr`
- Roles on `profiles` — agent, admin, etc.
- Server routes must validate seller/buyer ownership; service-role paths need explicit checks (see `listing-leads` capture security test)
- Lex routes require staff/admin session

## 12. Listing lifecycle

Typical flow: draft → submit → pending moderation → approved / rejected; hide/restore via moderation; expiry/renewal per vertical policy.

Approval pipeline tests: `src/lib/__tests__/listing-approval-pipeline.test.ts`.

## 13. Search architecture

- Property: search experience + SQL builders (`properties-filter-builder.ts`, hub SQL tests)
- Vehicles: vehicle search panel + hub SEO paths
- Electronics: `queryPublicElectronicsPage` in `listings.ts`
- Vertical isolation enforced in queries (`asset_type`, Lex vertical filters)

## 14. Enquiries

- Buyer UI: `listing-message-enquiry.tsx`
- API: `src/app/api/enquiries/route.ts`
- Seller inbox: `seller-leads-dashboard.tsx` — copy distinguishes saved vs notification delivered
- Mock journey tests: `listing-enquiries-journey.mock.test.ts`; staging SQL: `scripts/staging-verify-enquiry-rls.sql`

## 15. Favourites and saved searches

Tests: `favorites-toggle.test.ts`, saved-search tests under `src/lib/__tests__/`. Distinguish client-only vs server-backed in UI copy.

## 16. Notifications

SendChamp / email integrations — configure in env; do not claim delivery unless the pipeline confirms it.

## 17. Lex moderation

`/lex` staff console — listing cards use `listingPath()` for correct vertical URLs (`listing-path-moderation.test.ts`). Filters by vertical including electronics.

## 18. Trust and verification

Evidence-based model only — `docs/audits/TRUST_PASSPORT_EVIDENCE_MODEL.md`, `TRUST_AND_CLAIMS_AUDIT.md`. No fabricated NIN/CAC, scores, or star ratings in production UI.

## 19. Monetisation

Growth vs activated thresholds documented in `MONETISATION_MARKETPLACE_UX.md`. Policy code: `src/lib/monetization/`. **Do not flip live monetisation activation or mutate production subscription rows** without explicit authorization.

## 20. Payments and webhooks

Behind `ENABLE_PAYMENTS` / YIP configuration. Webhook handlers must verify signatures and idempotency — see `src/lib/payments/`.

## 21. Image uploads and storage

All uploads through `POST /api/media/upload` and `src/lib/media/` optimization pipeline. Bucket `property-media`.

## 22. Testing

```bash
npm run lint
npm run typecheck
npm run build
npm run test:universal-listing
npm run test:marketplace-pagination
npm run test:favorites
tsx --test src/lib/__tests__/launch-mode-electronics.test.ts
npm run test:listing-reports
npm run test:moderation-thresholds
npm run test:monetization-policy   # includes optional PG integration when configured
npm run test:e2e-public            # needs dev server or Playwright webServer
```

Label results: **mocked**, **local DB**, **staging-certified** — do not equate mocks with production RLS certification.

## 23. Build and deployment

```bash
npm run build
```

Push `main` → Coolify production build. Env on Coolify per `.env.example`. No Vercel requirement for yike.ng production.

## 24. Security-sensitive operations

- Service role client only on server
- RLS on buyer/seller data paths
- Rate limits (`api_abuse_guard` migration, shared rate-limit tests)
- `POST /api/listing-leads/capture` — seller/listing ownership validation

See `docs/audits/MARKETPLACE_RELEASE_READINESS.md`.

## 25. Known limitations

- Electronics inventory empty until real sellers publish (no seeded fake catalog in production)
- Buyer enquiry RLS migration pending staging apply
- Some Playwright tests skip when DB empty or server unavailable
- Properties MVP README lines may lag; trust audits supersede demo UI patterns

## 26. Staging dependencies

- Staging env check: `npm run staging:env-check`
- Migration validation: `npm run staging:validate-migrations`
- Certify script: `npm run staging:certify`

## 27. Recommended next priorities

1. Apply and verify `20261226180000_listing_enquiry_buyer_access.sql` on staging; run enquiry RLS SQL script
2. Production go/no-go for Electronics (`ENABLE_ELECTRONICS_MARKETPLACE=true`) with real inventory plan
3. Close remaining gaps in `docs/audits/PRODUCT_GAP_MATRIX.md`
4. Expand Playwright coverage for electronics seller create path when staging data exists

## Related documents

- `docs/IMPLEMENTATION_LOG.md` — batch history
- `docs/engineering/DEVELOPMENT_BACKLOG.md` — open work
- `docs/audits/*` — trust, monetisation, release readiness
- `AGENTS.md` — agent/operator quick reference