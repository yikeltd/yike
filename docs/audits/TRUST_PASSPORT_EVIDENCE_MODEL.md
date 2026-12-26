# Trust Passport — evidence model (Batch 13)

**Status:** Specification for marketplace MVP. Public UI remains in **preview** until rows in `trust_scores` / verification tables back each claim.

## Verification types

| Claim | What counts as evidence | Stored where | Who verifies | Public may see |
| --- | --- | --- | --- | --- |
| **Seller identity** | Govt ID / NIN match, phone OTP, email confirm | `profiles`, verification workflows, future `verification_records` | Staff / Lex, automated phone/email | “Verified seller” only when `is_verified_agent` or equivalent flag — not NIN detail |
| **Business (CAC)** | CAC registration match | Business verification table / Passport record | Staff | Business name + “verified business” badge only |
| **Listing verification** | Field checklist, media, location | `properties.is_verified_listing`, `yike_verified`, inspection artifacts | Staff / inspectors | “Verified listing” on listing cards when flag true |
| **Vehicle documents** | Registration, inspection report | Listing attributes + staff review | Staff / partner inspectors | Only attributes sellers submit and staff approve — no implied roadworthiness |
| **Property title** | Title type as declared by seller | `properties` fields | Not legal certification unless staff workflow says so | Declared title type only; no “government guaranteed” |

## States

Every credential: **unverified** → **pending** → **verified** | **rejected** | **expired**.

Public UI must not show **pending** as verified. **Rejected** and **expired** show as not verified.

## Trust score (`trust_scores`)

- Table purpose: **internal ranking and risk** (`internal_trust_score` on properties is staff-only per migration comment).
- Computation: events in `trust_score_events`, optional `manual_*` overrides by staff.
- **Defensibility:** A single public 0–100 number is **not defensible** until calculation is tied to auditable events and disclosed signals.
- **Decision (Batch 13):** Do **not** display numeric trust scores on public Passport except when loaded from authoritative `profiles.trust_score` with documented methodology — otherwise show **—** / “Not published”.
- Revocation: staff sets `score_frozen`, manual overrides, or entity suspension; events retained in `trust_score_events`.

## Audit history

- Append-only `trust_score_events` with `actor_id`, `reason`, `metadata`.
- Staff actions on listings/agents via Lex moderation logs (separate admin audit).

## Passport preview mode

`/trust/[userId]` uses `isMarketplacePreview: true` when served from in-memory Passport without DB-backed verifications. Banner required. No fabricated credentials.

## Future schema (migration files only — not applied in Batch 13)

Wire `getOrCreateTrustIdentity` to:

1. Read `trust_scores` for `entity_type = 'agent'` and `entity_id = userId`.
2. Read approved verification records only.
3. Omit score from public view when `confidence_score` below threshold or `score_frozen`.