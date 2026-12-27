#!/usr/bin/env node
// Build-time schema sync (runs inside the Vercel production build, where
// DATABASE_URL_OWNER exists; no-ops anywhere else — local dev, previews).
//
//   1. `prisma db push --skip-generate` — brings the Neon schema in line
//      with prisma/schema.prisma. WITHOUT --accept-data-loss on purpose:
//      push refuses any destructive change (a rename that drops a column
//      fails the build instead of eating data; additive models like
//      MediaBlob are applied cleanly). The generated client is committed
//      (src/generated/prisma), so generation is skipped here.
//   2. GRANTs on media_blobs — uploaded images are public content (the
//      /media route serves them to everyone), so read access for every
//      app role is fine regardless of which roles the DATABASE_URL_* vars
//      actually use. OWNER runs this, so it can always grant.
import { execSync } from "node:child_process";
import pg from "pg";

if (!process.env.DATABASE_URL_OWNER) {
  console.log("sync-schema: DATABASE_URL_OWNER not set — skipping (dev/preview)");
  process.exit(0);
}

console.log("sync-schema: applying prisma/schema.prisma (additive-only)…");
execSync("npx prisma db push", { stdio: "inherit" });

const client = new pg.Client({ connectionString: process.env.DATABASE_URL_OWNER });
try {
  await client.connect();
  // Idempotent; PUBLIC covers every role the three DATABASE_URLs use.
  // Prisma keeps the model name as the table name (quoted "MediaBlob").
  await client.query('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "MediaBlob" TO PUBLIC');
  console.log("sync-schema: MediaBlob grants OK");
} catch (e) {
  // Non-fatal: if the roles all share the owner user the grants are a no-op
  // anyway, and a failing grant must not take the whole site down.
  console.warn("sync-schema: GRANT failed (non-fatal):", e.message);
} finally {
  await client.end();
}
