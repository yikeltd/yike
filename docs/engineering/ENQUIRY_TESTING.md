# Enquiry testing strategy

## Layers

| Layer | Location | Certifies |
| --- | --- | --- |
| **Mocked unit tests** | `src/lib/__tests__/listing-enquiries-journey.mock.test.ts` | Access scoping, idempotency, notification failure vs persist — **not** Postgres RLS |
| **API contract (unauth)** | `e2e/enquiry-lifecycle.spec.ts` | Honest 401/503 when session or Supabase missing |
| **Staging-backed** | `e2e/enquiry-lifecycle-staging.spec.ts` | Full buyer/seller journey when `YIKE_STAGING_ENQUIRY_TESTS=1` and storage state paths are set |

## Fixtures (mocked)

- Buyer: `buyer-11111111-1111-4111-8111-111111111111`
- Seller A / B and listing A in the mock store

## Staging env (optional)

- `YIKE_STAGING_ENQUIRY_TESTS=1`
- `YIKE_STAGING_SUPABASE_URL`
- `YIKE_STAGING_BUYER_STORAGE` — Playwright storage state file
- `YIKE_STAGING_SELLER_STORAGE`

Never point tests at production credentials or data.