# Product gap matrix (master alignment)

Status key: **Done** · **Partial** · **Gap** · **Blocked** (external approval)

| Area | Vehicles | Properties | Electronics | Shared / notes |
|------|----------|------------|-------------|----------------|
| Launch visibility | Done | Done | **Done** (local default on; prod env-gated) | `launch-mode/index.ts` |
| Homepage / nav | Done | Done | **Done** (category rail, footer) | Header search copy updated |
| Browse + pagination | Done | Done | Partial (empty until real listings) | No fabricated inventory |
| Search / filters | Done | Done | Partial | Vertical-isolated queries |
| Listing detail | Done | Done | Done | `listingPath()` routing |
| Create / edit seller | Done | Done | Partial | APIs gated by flag |
| Enquiries | Partial | Partial | Partial | RLS migration **Blocked** staging apply |
| Favourites | Done | Done | Partial | Tests mocked + UI |
| Lex moderation | Done | Done | Done | Vertical filters |
| Trust UI honesty | Partial | Partial | Partial | Audits in `docs/audits/` |
| Monetisation policy | Partial | Partial | Partial | Do not activate live thresholds |
| SEO sitemap | Done | Done | **Done** when flag on | `/gadgets` redirect |
| E2E certification | Partial | Partial | Partial | Playwright public journeys |
| Mobile app / TWA | Partial | Partial | Gap | Separate `twa/` packages |

## Electronics root cause (resolved in code)

**Hidden because:** `isLaunchFeatureVisible("electronics_marketplace")` required `ENABLE_ELECTRONICS_MARKETPLACE=true` under non-strict launch mode, so local and staging showed roadmap UI only; homepage marked Electronics as “Soon”.

**Fix:** Default visible when `!isProductionEnv()`; explicit prod opt-in; navigation, sitemap, vertical registry, and `/gadgets` alias aligned.

## Outstanding (truthful)

1. Apply enquiry buyer RLS migration on staging — then re-run integration tests.
2. Production Electronics launch — founder sets `ENABLE_ELECTRONICS_MARKETPLACE=true` when inventory/moderation ready.
3. End-to-end seller electronics journey certification with real Supabase data on staging.