# Monetisation UX vs policy (Batch 13)

**Audit only** — monetisation not activated; no subscription changes.

## Authoritative policy

| Layer | Source |
| --- | --- |
| App caps | `GROWTH_PHASE_FREE_LISTING_CAP` (10), `MONETIZED_PHASE_FREE_LISTING_CAP` (3) in `agent-tiers.ts` |
| DB resolution | `yike_resolve_seller_listing_cap` in monetisation migration |
| Phase | `marketplace_monetization_policy` row (`growth` vs `monetized`) |

## UI surfaces checked

| Surface | Communicates | Consistent? |
| --- | --- | --- |
| `subscription-plans-manager.tsx` | Growth vs post-monetisation free caps | Yes — cites caps in copy |
| `plans-upgrade-card.tsx` | `activeCount` / `limit` from server | Yes — “∞” only when `limit == null` (developer/unlimited plans) |
| Listing create gate | Server `canCreateListing` / policy | Must match; staging to verify |
| Boost | Separate SKU | Copy: boosts ≠ listing capacity (`monetization/messages.ts`) |

## Gaps / staging

- Real subscription expiry and renewal flows need Paystack/Korapay staging keys.
- Phase transition (`growth` → `monetized`) must be tested on staging DB before changing seller-facing limits globally.
- Seller dashboard must not show paid entitlements as active without `subscription_plan_code` + valid `subscription_expires_at`.

## Decision

No local policy changes in Batch 13. Document staging checklist: env check → migration status → create listing until cap → upgrade path → entitlement preservation after expiry.