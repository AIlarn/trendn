#!/usr/bin/env node
// refresh-deodap-prices.mjs — scrape live prices + stock from deodap.in and
// apply them to the Neon Postgres DB. This is the snapshot side of the price
// pipeline:
//   scrape (this script, headless browser) -> data/deodap-prices.json
//   apply  (this script, via node-postgres) -> Product.priceMinor/...
// worker/price-sync.ts re-applies the same file on its schedule, and this
// script can re-run at any time — it MERGES with the previous snapshot, so
// a partial run never loses earlier prices.
//
// Why a headless browser: deodap.in fronts direct fetch() with a bot
// challenge. A real browser session establishes cookies, then we fetch
// Shopify's product JSON (<url>.js) from INSIDE the page (same-origin),
// in polite batches with delay + one backoff retry per item.
//
// Usage: node scripts/refresh-deodap-prices.mjs [--apply=false]
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile, writeFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import pg from "pg";

const run = promisify(execFile);
const ROOT = new URL("..", import.meta.url).pathname; // .../trendn/
const OUT_PATH = ROOT + "data/deodap-prices.json";
const BATCH = 6;
const DELAY_MS = 700;
const RETRY_WAIT_MS = 5000;

// Minimal .env loader (no dotenv dependency): first value wins.
function loadDotEnv(path) {
  try {
    for (const line of readFileSync(path, "utf-8").split("\n")) {
      const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  } catch {
    /* no .env — rely on the real environment */
  }
}
loadDotEnv(ROOT + ".env");

const DB_URL = process.env.DATABASE_URL_ADMIN || process.env.DATABASE_URL_OWNER;

function ab(...args) {
  return run("agent-browser", args, { timeout: 180_000, maxBuffer: 32 * 1024 * 1024 });
}

// --- Neon Postgres helpers (pooled connection, short-lived clients) ---

async function fetchTargets() {
  if (!DB_URL) throw new Error("no DATABASE_URL_ADMIN/.env — cannot read targets");
  const client = new pg.Client({ connectionString: DB_URL });
  await client.connect();
  try {
    const { rows } = await client.query(
      `SELECT p.slug, o.url FROM "Product" p
       LEFT JOIN "OutboundLink" o ON o."productId" = p.id
       WHERE p.status = 'PUBLISHED' AND o.url LIKE 'https://deodap.in/products/%'`,
    );
    return rows;
  } finally {
    await client.end();
  }
}

async function applyToDb(items, fetchedAt) {
  if (!DB_URL) throw new Error("no DATABASE_URL_ADMIN/.env — cannot apply");
  const client = new pg.Client({ connectionString: DB_URL });
  await client.connect();
  let changed = 0;
  try {
    await client.query("BEGIN");
    for (const it of items) {
      const { rows } = await client.query(
        `SELECT p.id, p."priceMinor" FROM "Product" p
         JOIN "OutboundLink" o ON o."productId" = p.id
         WHERE p.status = 'PUBLISHED' AND o.url LIKE '%/' || $1 LIMIT 5`,
        [it.handle],
      );
      for (const row of rows) {
        if (row.priceMinor !== it.priceMinor) changed++;
        await client.query(
          `UPDATE "Product" SET "priceMinor" = $1, "mrpMinor" = $2, "stock" = $3,
             "priceFetchedAt" = $4::timestamptz, "updatedAt" = $5::timestamptz
           WHERE id = $6`,
          [
            it.priceMinor,
            it.mrpMinor,
            it.available === null ? "UNKNOWN" : it.available ? "IN_STOCK" : "OUT_OF_STOCK",
            it.at ?? fetchedAt,
            new Date().toISOString(),
            row.id,
          ],
        );
      }
    }
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    await client.end();
  }
  return changed;
}

async function main() {
  const apply = !process.argv.includes("--apply=false");

  // 1. live products + outbound supplier URLs
  const rows = await fetchTargets();
  const handles = rows
    .map((r) => ({ slug: r.slug, handle: String(r.url).split("/").filter(Boolean).pop() }))
    .filter((r) => r.handle && r.handle.length > 3);
  console.log(JSON.stringify({ evt: "targets", count: handles.length }));
  if (handles.length === 0) process.exit(0);

  // 2. fresh page -> fresh session cookies (defeats the challenge reliably)
  await ab("open", "https://deodap.in/products/" + handles[0].handle);
  await new Promise((r) => setTimeout(r, 4000));

  // 3. fetch product JSON same-origin, in batches, one retry each
  const items = [];
  let errors = 0;
  for (let i = 0; i < handles.length; i += BATCH) {
    const batch = handles.slice(i, i + BATCH).map((h) => h.handle);
    const js =
      "(async () => { const out = []; const hs = " +
      JSON.stringify(batch) +
      "; for (const h of hs) { let it = null; for (let attempt = 0; attempt < 2; attempt++) { try { const r = await fetch('/products/' + h + '.js', { headers: { accept: 'application/json' } }); if (r.ok) { const j = await r.json(); it = { handle: h, price: j.price, compare: j.compare_at_price ?? null, available: j.available ?? null, at: new Date().toISOString() }; break; } if (attempt === 0 && (r.status === 429 || r.status === 403 || r.status >= 500)) { await new Promise((w) => setTimeout(w, " +
      RETRY_WAIT_MS +
      ")); continue; } it = { handle: h, err: r.status }; break; } catch (e) { it = { handle: h, err: String(e).slice(0, 60) }; } } out.push(it || { handle: h, err: 'none' }); await new Promise((r2) => setTimeout(r2, " +
      DELAY_MS +
      ")); } return JSON.stringify(out); })()";
    try {
      const { stdout } = await ab("eval", js);
      const parsed = JSON.parse(stdout.trim().replace(/^"|"$/g, "").replace(/\\"/g, '"'));
      for (const it of parsed) {
        if (typeof it.price === "number" && it.price >= 5000 && it.price <= 10000000) {
          items.push({
            handle: it.handle,
            priceMinor: it.price,
            mrpMinor: typeof it.compare === "number" && it.compare >= it.price ? it.compare : null,
            available: typeof it.available === "boolean" ? it.available : null,
            at: typeof it.at === "string" ? it.at : new Date().toISOString(),
          });
        } else if (it.err) {
          errors++;
        }
      }
    } catch {
      errors += batch.length;
    }
    process.stdout.write(`  batch ${Math.floor(i / BATCH) + 1}/${Math.ceil(handles.length / BATCH)}: ${items.length} ok\n`);
  }

  // 4. merge with the previous snapshot (new wins; old entries retained)
  let prev = [];
  try {
    prev = (JSON.parse(await readFile(OUT_PATH, "utf-8"))?.items ?? []).filter(
      (x) => x && typeof x.handle === "string",
    );
  } catch {
    /* first run */
  }
  const byHandle = new Map(prev.map((p) => [p.handle, p]));
  for (const it of items) byHandle.set(it.handle, it);
  const fetchedAt = new Date().toISOString();
  const file = {
    fetchedAt,
    source: "deodap.in (headless same-origin fetch)",
    items: [...byHandle.values()],
  };
  await writeFile(OUT_PATH, JSON.stringify(file, null, 1));
  const fresh = items.length;
  console.log(JSON.stringify({ evt: "scraped", ok: fresh, errors, retained: prev.length }));

  // 5. apply to the DB (idempotent, volatile fields only)
  if (apply && file.items.length > 0) {
    const changed = await applyToDb(file.items, fetchedAt);
    console.log(JSON.stringify({ evt: "applied", snapshot: file.items.length, changed }));
  }

  process.exit(fresh / handles.length >= 0.6 ? 0 : 1);
}

main().catch((e) => {
  console.error(JSON.stringify({ evt: "failed", err: String(e).slice(0, 300) }));
  process.exit(1);
});
