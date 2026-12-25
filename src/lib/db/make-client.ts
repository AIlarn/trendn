// Prisma client bootstrap - blueprint ch. 5.2.
// Neon Lakebase Postgres through the node-postgres driver adapter
// (@prisma/adapter-pg + pg), which is Neon's recommended driver for Vercel
// (Node.js runtime). The POOLED connection string (-pooler host) is used for
// application traffic; clients are memoized by their callers (dbPublic /
// dbAdmin), so one pg Pool per client is reused across requests.
// No 'server-only' import here: the worker must be able to use this module too.
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

export function makeClient(connectionString: string): PrismaClient {
  const adapter = new PrismaPg({ connectionString, max: 5 });
  return new PrismaClient({ adapter });
}
