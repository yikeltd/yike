# Supabase migration register (handover snapshot)

Apply migrations **in filename order** on each environment. Only apply files not already recorded in `supabase migration list` for that project.

**Legend:** Staging verify = run against staging before production. Production = requires explicit approval.

## Recent marketplace / trust / monetisation (2026-12 → 2026-10)

| Migration | Purpose | Dependencies | Safe to apply* | Staging | Production |
|-----------|---------|--------------|----------------|---------|------------|
| `20261013120000_universal_listing_foundation.sql` | Universal listing `asset_type`, electronics column support | prior schema | If not on DB | Yes | Per release process |
| `20261225120000_marketplace_monetization_policy.sql` | Monetisation policy tables/functions | universal listing | If not on DB | Yes | Approved only |
| `20261225140000_monetization_reconcile_and_resolver_parity.sql` | Policy resolver parity | monetization_policy | If not on DB | Yes | Approved only |
| `20261226120000_public_discovery_indexes.sql` | Discovery performance indexes | listings volume | Yes | Yes | Yes |
| `20261226140000_api_abuse_guard.sql` | Abuse guard / rate limit storage | — | Yes | Yes | Yes |
| `20261226180000_listing_enquiry_buyer_access.sql` | Buyer read own `listing_leads` via RLS | listing_leads exists | Yes | **Required before buyer history certified** | Approved only |

\*Safe assumes migration not already applied and backups taken per team standard.

## Pending handover action

**`20261226180000_listing_enquiry_buyer_access.sql`** — documented in Batch 12 security review; **not applied** during master alignment. Verify with:

```bash
npm run db:status
```

Post-apply: run `scripts/staging-verify-enquiry-rls.sql` on staging.

Older migrations (trust, BTOS, financial ledger, launch pins) are already on production per historical deploys — do not re-run. Use `db:status` diff to confirm.