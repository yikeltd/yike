# Isolated E2E test environment (Yike)

Do **not** point Playwright or seed scripts at production Supabase or production accounts.

## Prerequisites

1. A dedicated Supabase project (staging or local `supabase start`).
2. Apply all migrations from `supabase/migrations/` to that project only.
3. Copy `.env.example` to `.env.e2e.local` with staging keys (never commit).

## Environment variables

| Variable | Purpose |
|----------|---------|
| `PLAYWRIGHT_BASE_URL` | App under test (e.g. `http://127.0.0.1:3001`) |
| `PLAYWRIGHT_SKIP_SERVER` | Set when you start the app yourself |
| `NEXT_PUBLIC_SUPABASE_URL` | Staging project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Staging anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Staging service role (reports API, seed) |
| `YIKE_E2E_STAGING_PROJECT_REF` | Non-production Supabase ref (must not be `hlpojfurfldvcxfxhveg`) |
| `YIKE_E2E_BUYER_EMAIL` / `YIKE_E2E_BUYER_PASSWORD` | Synthetic buyer |
| `YIKE_E2E_SELLER_EMAIL` / `YIKE_E2E_SELLER_PASSWORD` | Synthetic seller (future publish tests) |
| `YIKE_E2E_MOD_EMAIL` / `YIKE_E2E_MOD_PASSWORD` | Lex staff (moderation tests) |
| `YIKE_E2E_LISTING_ID` | Approved listing UUID on staging |
| `YIKE_E2E_AGENT_ID` | `agent_id` for that listing (lead track tests) |
| `YIKE_OTP_SERVER_TOKEN` | Required on app server for lead persistence in E2E |

## Running public journeys

```bash
npm run build
npm run start -- -p 3001
PLAYWRIGHT_BASE_URL=http://127.0.0.1:3001 PLAYWRIGHT_SKIP_SERVER=1 npx playwright test e2e/marketplace-public-journeys.spec.ts
```

## Provision synthetic users (staging only)

```bash
YIKE_E2E_STAGING_PROJECT_REF=<your-staging-ref> \
SUPABASE_URL=https://<ref>.supabase.co \
SUPABASE_SERVICE_ROLE_KEY=... \
node scripts/e2e-provision-staging.mjs
```

## Running authenticated journeys

Full suite (`e2e/marketplace-operations.spec.ts`) runs only when **all** vars in `e2e/helpers/staging-env.ts` are set and URL is not production. Otherwise the describe block is **skipped** (not counted as pass).

```bash
PLAYWRIGHT_BASE_URL=http://127.0.0.1:3001 PLAYWRIGHT_SKIP_SERVER=1 \
  npx playwright test e2e/marketplace-operations.spec.ts
```

## Synthetic data (manual checklist)

- Create one `user` and one `agent` profile via signup or SQL seed.
- Publish one approved property and one approved vehicle.
- Create one staff account with a role that can access `/lex/auth/reports`.
- Record UUIDs in your private `.env.e2e.local` only.

## Blocked without staging

- Full buyer report → Lex moderation UI test.
- Seller create/upload/publish with real storage.
- Subscription capacity against live policy row.
- Cross-device favorites (needs two browsers + same staging user).