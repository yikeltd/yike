# Production & staging operations checklist (read-only audit)

No production changes from this document — verification steps for founders and deployers.

## Environment variables

- Cross-check Coolify env against `.env.example`.
- Required for marketplace core: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `YIKE_OTP_SERVER_TOKEN` (lead logging RPC), `YIKE_PIN_PEPPER`, `CRON_SECRET`.
- Run `/api/admin/env-health` (staff) after deploy; fix any `configured: false` probes.

## Cron

- `POST /api/cron/listing-operations` — requires `Authorization: Bearer $CRON_SECRET`.
- Confirm Coolify or external scheduler hits staging weekly before enabling new jobs in prod.

## Email / notifications

- `npm run notifications:test` against staging Sendchamp keys.
- Verify admin alert inbox env used by `getAdminAlertInbox()`.

## Error logging

- Server routes log `[namespace]` errors to stdout; aggregate via Coolify/log drain.
- Lead/report failures return **503** with `{ error }` — monitor 503 rate on `/api/leads/track` and `/api/reports/listing`.

## Backups

- Supabase project: enable PITR on production; document restore drill in internal runbook.
- Media: Supabase storage buckets — confirm RLS and signed URL policy for uploads.

## Migrations

- Order: filenames in `supabase/migrations/` (timestamp prefix).
- Staging apply order: discovery indexes (`20261226120000_*`) then abuse guard (`20261226140000_*`).
- Never run pending migrations against production until staging load-test sign-off.

## Storage / uploads

- Agent uploads flow through `src/lib/media/` pipeline; admin uploads use `requireAdminApi`.
- Confirm bucket policies block public write.

## Staging verification sequence

1. `scripts/e2e-provision-staging.mjs` on staging project ref only.
2. `docs/engineering/STAGING_DISCOVERY_INDEXES.md` — apply + EXPLAIN.
3. `docs/engineering/E2E_TEST_ENV.md` — Playwright with `.env.e2e.local`.
4. `node scripts/lighthouse-baseline.mjs` with `BASE_URL` staging URL.

## Multi-instance

- After applying `api_abuse_events` migration, report rate limits are shared across nodes.
- Until migration is applied, limits fall back to per-instance memory (documented in IMPLEMENTATION_LOG).