import assert from "node:assert/strict";
import test from "node:test";

const databaseUrl =
  process.env.YIKE_PG_TEST_URL ??
  process.env.SUPABASE_DB_URL ??
  process.env.DATABASE_URL;

test("PG monetisation integration (optional)", async (t) => {
  if (!databaseUrl) {
    t.diagnostic(
      "Skipped: set YIKE_PG_TEST_URL to run SQL smoke tests against a migrated database."
    );
    return;
  }

  let pgModule;
  try {
    pgModule = await import("pg");
  } catch {
    t.skip("Install devDependency `pg` to run Postgres monetisation integration tests");
    return;
  }

  const client = new pgModule.default.Client({ connectionString: databaseUrl });
  await client.connect();
  t.after(async () => {
    await client.end();
  });

  const policyResult = await client.query(
    "SELECT phase FROM marketplace_monetization_policy WHERE id = 1"
  );
  if (!policyResult.rows.length) {
    t.skip("marketplace_monetization_policy not applied on this database");
    return;
  }

  const fnResult = await client.query(
    `SELECT proname FROM pg_proc p
     JOIN pg_namespace n ON n.oid = p.pronamespace
     WHERE n.nspname = 'public' AND proname = 'yike_marketplace_monetization_reconcile'`
  );
  assert.ok(fnResult.rows.length > 0, "reconcile RPC must exist after follow-up migration");

  await client.query("SELECT public.yike_marketplace_monetization_reconcile()");
});