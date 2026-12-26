#!/usr/bin/env node
// migrate-sqlite-to-neon.mjs — one-time: copy every row of the legacy SQLite
// dev.db (prisma/dev.db) into the Neon Postgres database. Run `pnpm db:push`
// FIRST so the schema exists on Neon, then this script.
//
// Type mapping (SQLite -> Postgres):
//   INTEGER 0/1 -> boolean        (isDemo, isBot, handled, disabled, draftsUsedAI)
//   ISO TEXT    -> timestamp      (Prisma stores DateTime as ISO text in SQLite)
//   REAL / INTEGER / TEXT -> pass through
//
// Aborts if "Product" already has rows (use --force to TRUNCATE + redo).
// After inserting Category rows the identity sequence is re-synced.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import pg from "pg";

const require_ = createRequire(import.meta.url);
const Database = require_("better-sqlite3");

const ROOT = new URL("..", import.meta.url).pathname;

// Minimal .env loader (no dotenv dependency): first value wins.
function loadDotEnv(path) {
  try {
    for (const line of readFileSync(path, "utf-8").split("\n")) {
      const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  } catch {
    /* no .env */
  }
}
loadDotEnv(ROOT + ".env");

// Migrations belong on the DIRECT (non-pooled) connection per Neon guidance.
const DB_URL = process.env.DATABASE_URL_OWNER || process.env.DATABASE_URL_ADMIN;
if (!DB_URL) {
  console.error("No DATABASE_URL_OWNER / DATABASE_URL_ADMIN — set .env first.");
  process.exit(1);
}

// Insert order: parents first (FK constraints).
const ORDER = [
  "Category",
  "Product",
  "OutboundLink",
  "ProductImage",
  "ClickEvent",
  "TrendSnapshot",
  "SocialPost",
  "AdminUser",
  "AdminSession",
  "AuditLog",
  "Setting",
  "ContactMessage",
  "AgentRun",
];

async function main() {
  const force = process.argv.includes("--force");
  const src = new Database(ROOT + "prisma/dev.db", { readonly: true });
  const client = new pg.Client({ connectionString: DB_URL });
  await client.connect();

  const existing = await client.query('SELECT COUNT(*)::int AS c FROM "Product"');
  if (existing.rows[0].c > 0 && !force) {
    console.error(`Target already has ${existing.rows[0].c} Product rows — aborting. Use --force to truncate + redo.`);
    await client.end();
    process.exit(1);
  }
  if (force) {
    await client.query('TRUNCATE ' + ORDER.map((t) => `"${t}"`).join(", ") + " RESTART IDENTITY CASCADE");
    console.log("TRUNCATE done (--force).");
  }

  await client.query("BEGIN");
  try {
    for (const table of ORDER) {
      const rows = src.prepare(`SELECT * FROM "${table}"`).all();
      if (rows.length === 0) {
        console.log(`${table}: 0 rows (skipped)`);
        continue;
      }
      const cols = await client.query(
        `SELECT column_name, data_type FROM information_schema.columns
         WHERE table_schema = 'public' AND table_name = $1 ORDER BY ordinal_position`,
        [table],
      );
      const colTypes = new Map(cols.rows.map((r) => [r.column_name, r.data_type]));
      const names = cols.rows.map((r) => r.column_name);

      for (const row of rows) {
        const params = names.map((n) => {
          const v = row[n];
          const t = colTypes.get(n);
          if (v === null || v === undefined) return null;
          if (t === "boolean") return v === 1 || v === true || v === "1";
          return v; // text / integer / real / ISO-timestamp-as-text pass through
        });
        const ph = names.map((_, i) => `$${i + 1}`).join(", ");
        await client.query(
          `INSERT INTO "${table}" (${names.map((n) => `"${n}"`).join(", ")}) VALUES (${ph})`,
          params,
        );
      }
      console.log(`${table}: ${rows.length} rows`);
    }
    // Re-sync the autoincrement sequence now that explicit ids were inserted.
    await client.query(
      `SELECT setval(pg_get_serial_sequence('"Category"', 'id'), (SELECT COALESCE(MAX(id), 1) FROM "Category"))`,
    );
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    src.close();
  }

  console.log("\n--- verify (row counts on Neon) ---");
  let total = 0;
  for (const table of ORDER) {
    const n = (await client.query(`SELECT COUNT(*)::int AS c FROM "${table}"`)).rows[0].c;
    total += n;
    console.log(`  ${table}: ${n}`);
  }
  console.log(`TOTAL: ${total} rows`);
  await client.end();
}

main().catch((e) => {
  console.error("MIGRATION FAILED:", String(e).slice(0, 600));
  process.exit(1);
});
