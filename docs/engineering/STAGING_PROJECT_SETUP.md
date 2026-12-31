# Staging Supabase project setup (founder authorization required)

This repository’s linked `supabase/config.toml` points at **production** (`hlpojfurfldvcxfxhveg`). Certification must use a **separate** Supabase project.

Do **not** run certification scripts against production URLs or database connection strings.

## 1. Create project (dashboard)

1. Supabase dashboard → New project (e.g. `yike-staging`).
2. Record **project ref** (subdomain) — must **not** be `hlpojfurfldvcxfxhveg`.
3. Set a strong database password; store in team vault.

## 2. Local env (no secrets in git)

```bash
cp docs/engineering/STAGING_ENV_TEMPLATE.env.example .env.staging.local
# Fill values from staging dashboard → Settings → API
```

Run probe (no secret output):

```bash
node scripts/staging-env-check.mjs
```

Exit code `0` only when staging is fully wired for certification.

## 3. Bootstrap database schema

**Option A — full history (recommended)**

```bash
# One-time: link CLI to STAGING (do not commit .supabase linked to staging if repo policy forbids)
export SUPABASE_PROJECT_REF=<staging-ref>
export SUPABASE_ACCESS_TOKEN=<token>
supabase link --project-ref "$SUPABASE_PROJECT_REF"
supabase db push
```

**Option B — Batch 7 bundle only (empty DB with baseline already applied)**

```bash
export YIKE_STAGING_DATABASE_URL='postgresql://postgres.[ref]:[password]@...'
export YIKE_STAGING_PROJECT_REF=<staging-ref>
export YIKE_STAGING_CERTIFY_APPLY=1
node scripts/staging-apply-migrations.mjs
```

Validate files first:

```bash
node scripts/validate-staging-migrations.mjs
```

## 4. OTP token parity

Copy `YIKE_OTP_SERVER_TOKEN` from production **only if** staging `yike_internal_config` was seeded to match — otherwise generate a new token and insert into staging `yike_internal_config` (see migrations / admin bootstrap).

## 5. Synthetic certification data

```bash
node scripts/e2e-provision-staging.mjs
node scripts/staging-seed-certification.mjs
```

Paste printed `YIKE_E2E_LISTING_ID` / `YIKE_E2E_AGENT_ID` into `.env.staging.local`.

## 6. Run certification

```bash
npm run build
npm run start -- -p 3001
# separate shell, load staging env:
set -a && source .env.staging.local && set +a
node scripts/staging-certify.mjs
```

## Rollback

- Indexes: see `docs/engineering/STAGING_DISCOVERY_INDEXES.md`.
- Certification seed: `node scripts/staging-seed-certification.mjs --purge`.
- Monetisation: restore from Supabase backup / PITR — do not hand-roll on production.