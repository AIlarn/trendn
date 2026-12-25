// Prisma client bootstrap - blueprint ch. 5.2.
// SANDBOX ADAPTATION: the blueprint uses @prisma/adapter-pg against PostgreSQL
// with two least-privilege roles. This sandbox runs SQLite via the
// better-sqlite3 driver adapter; both URLs point at the same file and the
// separation is enforced at the application layer (DTO selects, requireAdmin()).
// No 'server-only' import here: the worker must be able to use this module too.
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@/generated/prisma/client";

export function makeClient(connectionString: string): PrismaClient {
  const url = connectionString.replace(/^file:/, "");
  const adapter = new PrismaBetterSqlite3({ url });
  return new PrismaClient({ adapter });
}
