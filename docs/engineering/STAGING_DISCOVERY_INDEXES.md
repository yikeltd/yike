# Staging verification: public discovery indexes

Migration file: `supabase/migrations/20261226120000_public_discovery_indexes.sql`

**Do not apply on production until staging sign-off.**

## Apply (staging only)

1. Open Supabase SQL editor for the **staging** project.
2. Paste and run the migration SQL once.
3. Run `npm run db:status` locally with the staging link to confirm the migration file is recorded if you use CLI push on staging.

## Load-test checklist

With staging data (≥5k approved listings recommended):

| Query | Params | Pass criteria |
|-------|--------|----------------|
| Property search | `/search` default page | p95 server time stable vs pre-index |
| Student hub | `hub=student` | No full-table seq scan in `EXPLAIN (ANALYZE)` |
| Affordable hub | `hub=affordable` | Index `properties_affordable_rent_idx` used for rent branch |
| Vehicles | `/vehicles?verified=1` | Count matches first page length |
| Featured | `featured=1` | Uses partial indexes on `status = approved` |

## EXPLAIN sample (SQL editor)

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT id FROM properties
WHERE status = 'approved'
  AND expires_at > NOW()
  AND (availability_status IS NULL OR availability_status = 'available')
ORDER BY created_at DESC
LIMIT 24;
```

Expect `Index Scan` or `Bitmap Index Scan` on `properties_public_discovery_idx` after migration.

## Rollback (staging)

```sql
DROP INDEX IF EXISTS properties_public_discovery_idx;
DROP INDEX IF EXISTS properties_student_hub_idx;
DROP INDEX IF EXISTS properties_affordable_rent_idx;
```