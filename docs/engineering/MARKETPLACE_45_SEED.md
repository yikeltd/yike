# Marketplace 45 seed (15 + 15 + 15)

Idempotent script for **exactly 45** sample listings — 15 each for **Property**, **Vehicles**, and **Electronics**.

## Safety

| Rule | Detail |
|------|--------|
| Production | Refuses `hlpojfurfldvcxfxhveg` unless `ALLOW_PRODUCTION_SEED=1` |
| Preferred target | Staging sandbox `gyxemepnrkwxocgzfbeo` or local Supabase |
| Tagging | `attributes.is_sample`, `is_demo`, `seed_namespace=yike-marketplace-45-v1` |
| Stable IDs | Upsert by UUID only — does not overwrite unrelated listings |

## Commands

```bash
# Plan only (safe on any machine)
npm run seed:marketplace-45:dry

# Write (requires .env.local with sandbox/local service role)
npm run seed:marketplace-45

npm run seed:marketplace-45 -- --validate-only
npm run seed:marketplace-45 -- --purge
```

## Required env (.env.local)

```bash
NEXT_PUBLIC_SUPABASE_URL=https://gyxemepnrkwxocgzfbeo.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<sandbox-service-role>
APP_ENV=development
```

Do **not** point at production for sample inventory.

## Files

| Path | Role |
|------|------|
| `scripts/seed-marketplace-45.ts` | Runner |
| `scripts/lib/marketplace-45-catalog.ts` | 45 listing definitions |
| `scripts/lib/supabase-seed-safety.ts` | Project ref guards |

## Related

- Full-scale demo seed: `scripts/seed-demo-marketplace.ts` (300+ properties)
- UI empty-state fixtures: `src/lib/demo-ui-fixtures.ts` (no DB)