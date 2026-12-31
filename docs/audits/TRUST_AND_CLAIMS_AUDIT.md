# Trust and claims audit — Batch 12

**Date:** 2025-12-26 · **Scope:** Public + authenticated marketplace surfaces (not internal Lex admin tools unless buyer-visible).

## Method

Repository search for ratings, trust scores, verification copy, demo conversations, placeholder stats, and operational claims. Each row: surface → evidence → decision.

## Findings and decisions

| ID | Surface | Audience | Issue | Backed by data? | Decision |
| --- | --- | --- | --- | --- | --- |
| T-01 | `property-card.tsx` | Buyers | Hardcoded `4.8★` on every card | No | **Fixed:** show “Verified listing” only when `is_verified_listing` / `yike_verified`. |
| T-02 | `seller-command-center.tsx` | Sellers | “Basic Verified” for unverified agents | Misleading | **Fixed:** “Verification pending” vs “Verified seller”. |
| T-03 | `vehicle-detail-experience.tsx` | Buyers | Fake dealer score (batch 11) | — | Already removed in `99758955`. |
| T-04 | `unified-listing-detail.tsx` | N/A (unused) | Fake trust 4.8, profile likes, spec/title placeholders | No | **Fixed** + file banner: prototype, not on production routes. |
| T-05 | `partner-directory-card.tsx` | Developers | Static partner ratings/dispatches | No | **Fixed:** demonstration banner at top. |
| T-06 | `/trust/[userId]` + `identity/service.ts` | Buyers / public | Fabricated NIN/CAC/inspections and 4.9 rating | No | **Fixed:** empty verifications, preview banner, profile-backed names; metadata honest. |
| T-07 | `lib/mock-listings` + `isDemoProperty` | Buyers (offline) | Demo listings when Supabase empty | Explicit demo IDs | **Keep:** analytics/save/lead actions disabled; Lex labels “Sample Listing”. |
| T-08 | Developer `/developers/load-testing*` | Developers | Simulated 100k user benchmarks | Fiction for dev portal | **Fixed (Batch 13):** simulation banner; metadata honest; not production claims. |
| T-09 | `subscriptions/constants.ts` “Basic Verified” | Sellers (copy) | Product tier name | Plan label | **Keep** as plan feature name; distinct from fake activity. |
| T-10 | Vehicle/property detail pages | Buyers | “Verified” seller copy | `isVerifiedAgent()` | **Keep** when agent flags justify; no numeric score unless `trust_score` present. |

## Unresolved / follow-up

| ID | Item | Owner action |
| --- | --- | --- |
| U-01 | Public Passport / trust pages if they read `identity/service` mock | Wire to real trust_scores or gate behind “preview”. |
| U-02 | Default property features lists in listing forms | Ensure publish flow does not invent amenities not in DB. |
| U-03 | WhatsApp handoff implies real-time chat | Copy already distinguishes written enquiry vs channel; keep monitoring. |

## Batch 12 code changes

See git commit for batch 12: property card, seller dashboard badge, partner directory banner, unified listing prototype cleanup, lead capture seller/listing validation.