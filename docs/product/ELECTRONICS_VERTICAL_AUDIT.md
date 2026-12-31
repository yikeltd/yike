# Electronics vertical — feasibility audit (Batch 9)

## Database

| Item | Status |
|------|--------|
| `properties.asset_type` includes `ELECTRONICS` | ✅ (`20261013120000_universal_listing_foundation.sql`) |
| Dedicated electronics table | ❌ — uses universal `properties` row + `attributes` JSON |
| Monetisation / capacity | ✅ shared seller caps (same as property/vehicle) |

## Listing engine

| Item | Status |
|------|--------|
| Category manifest `electronics` | ✅ `src/lib/listing-engine/categories/electronics.ts` |
| Submit adapter | ✅ `/api/agent/electronics/create` |
| Seller UI | ✅ `/agent/listings/electronics` (gated) |

## Discovery

| Item | Status |
|------|--------|
| Public browse `/electronics` | ✅ when `ENABLE_ELECTRONICS_MARKETPLACE=true` |
| Detail `/electronics/[slug]` | ✅ |
| Search filters (category, brand, condition, price) | ✅ server-side in `queryPublicElectronicsPage` |
| Dedicated card component | 🟡 reuses `PropertyCard` + `listingPath()` |

## Launch gate

Electronics stays **off** in production posture until `ENABLE_ELECTRONICS_MARKETPLACE=true` (see `src/lib/launch-mode/index.ts`). Roadmap copy shows when disabled — no fake inventory.

## Not in this batch

- Saved-search alerts for electronics-specific hubs
- Lex moderation presets for electronics fraud patterns
- Staging E2E sell/buy electronics journey (needs env + migration `20261226180000` buyer RLS)