// Prisma 7 configuration (blueprint ch. 5.2).
// Migrations run with the OWNER role only (ops machine or CI), never from the app.
// SANDBOX ADAPTATION: the blueprint uses PostgreSQL with two least-privilege roles
// (web_ro / admin_rw, see sql/roles.sql in ch. 5.3). This sandbox has no
// PostgreSQL service, so the demo runs on SQLite through a driver adapter.
// The role separation is enforced at the application layer instead (DTO selects,
// requireAdmin() before every admin query); see ADAPTATIONS.md.
import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: env("DATABASE_URL_OWNER") },
});
