// Quick DB state inspector (Neon Postgres via node-postgres).
// Reads DATABASE_URL_ADMIN / DATABASE_URL_OWNER from .env or the environment.
const { readFileSync } = require("node:fs");

try {
  for (const line of readFileSync(require("node:path").join(__dirname, "..", ".env"), "utf-8").split("\n")) {
    const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
} catch { /* no .env */ }

const pg = require("pg");
const url = process.env.DATABASE_URL_ADMIN || process.env.DATABASE_URL_OWNER;
if (!url) { console.error("no DATABASE_URL found"); process.exit(1); }

const client = new pg.Client({ connectionString: url });
const q = async (sql) => (await client.query(sql)).rows;

(async () => {
  await client.connect();

  console.log("products total:", (await q('SELECT COUNT(*)::int AS c FROM "Product"'))[0].c);
  console.log("published:", (await q(`SELECT COUNT(*)::int AS c FROM "Product" WHERE status = 'PUBLISHED'`))[0].c);
  console.log("images:", (await q('SELECT COUNT(*)::int AS c FROM "ProductImage"'))[0].c);
  console.log("outbound links:", (await q('SELECT COUNT(*)::int AS c FROM "OutboundLink"'))[0].c);
  console.log("clicks:", (await q('SELECT COUNT(*)::int AS c FROM "ClickEvent"'))[0].c);

  console.log("\npublished per category:");
  for (const r of await q(`SELECT c.slug, COUNT(p.id)::int AS n FROM "Category" c
    LEFT JOIN "Product" p ON p."categoryId" = c.id AND p.status = 'PUBLISHED'
    GROUP BY c.slug ORDER BY c.slug`)) {
    console.log(`  ${r.slug}: ${r.n}`);
  }

  console.log("\nstatus counts:");
  for (const r of await q(`SELECT status, COUNT(*)::int AS n FROM "Product" GROUP BY status`)) {
    console.log(`  ${r.status}: ${r.n}`);
  }

  console.log("\nadmins:");
  for (const a of await q(`SELECT id, email, role, disabled, "lastLoginAt", "lockedUntil", ("totpSecretEnc" IS NOT NULL) AS "hasTotp" FROM "AdminUser"`)) {
    console.log(" ", JSON.stringify(a));
  }

  console.log("\ntop 8 published by trendScore:");
  for (const p of await q(`SELECT slug, title, "priceMinor", "isDemo", "imageRights", "trendScore", stock FROM "Product" WHERE status = 'PUBLISHED' ORDER BY "trendScore" DESC LIMIT 8`)) {
    console.log(`  ${Number(p.trendScore).toFixed(1)} | ₹${(p.priceMinor / 100).toFixed(0)} | ${p.slug} | demo=${p.isDemo} rights=${p.imageRights} stock=${p.stock}`);
  }

  console.log("\nimage rights distribution (published):");
  for (const r of await q(`SELECT "imageRights", COUNT(*)::int AS n FROM "Product" WHERE status='PUBLISHED' GROUP BY "imageRights"`)) {
    console.log(`  ${r.imageRights}: ${r.n}`);
  }

  console.log("\noutbound sample:");
  for (const r of await q("SELECT url FROM \"OutboundLink\" LIMIT 3")) console.log("  " + r.url);

  console.log("\nimages without product:");
  console.log((await q(`SELECT COUNT(*)::int AS c FROM "ProductImage" pi LEFT JOIN "Product" p ON pi."productId" = p.id WHERE p.id IS NULL`))[0].c);

  console.log("\nproducts missing images (published):");
  for (const r of await q(`SELECT p.slug, COUNT(pi.id)::int AS n FROM "Product" p
    LEFT JOIN "ProductImage" pi ON pi."productId" = p.id
    WHERE p.status='PUBLISHED' GROUP BY p.id HAVING COUNT(pi.id) = 0 LIMIT 10`)) {
    console.log("  " + r.slug);
  }

  console.log("\nproducts missing outbound link (published):");
  for (const r of await q(`SELECT slug FROM "Product" p LEFT JOIN "OutboundLink" o ON o."productId" = p.id WHERE p.status='PUBLISHED' AND o."productId" IS NULL`)) {
    console.log("  " + r.slug);
  }

  await client.end();
})().catch(async (e) => {
  console.error("db-state error:", String(e).slice(0, 300));
  await client.end().catch(() => {});
  process.exit(1);
});
