// neon-probe.mjs — dev utility: verify Neon Postgres reachability and
// whether the target database is empty. Connection string comes from the
// NEON_URL env var (never hardcoded). Uses node-postgres, the same driver
// the app itself uses in production (see src/lib/db/make-client.ts).
import pg from "pg";

const url = process.env.NEON_URL;
if (!url) {
  console.error("NEON_URL not set");
  process.exit(2);
}
const variant = process.env.NEON_URL_VARIANT || "default";
const client = new pg.Client({ connectionString: url });
try {
  await client.connect();
  const r = await client.query("SELECT version() AS v, current_database() AS db, current_user AS u");
  console.log(`[variant=${variant}] CONNECTED db=${r.rows[0].db} user=${r.rows[0].u}`);
  console.log(String(r.rows[0].v).slice(0, 90));
  const t = await client.query(
    "SELECT COUNT(*)::int AS c FROM information_schema.tables WHERE table_schema = 'public'",
  );
  console.log("existing public tables:", t.rows[0].c);
  await client.end();
  process.exit(0);
} catch (e) {
  console.error(`[variant=${variant}] FAILED:`, String(e).slice(0, 300));
  await client.end().catch(() => {});
  process.exit(1);
}
