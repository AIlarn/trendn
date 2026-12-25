// One-off test of the worker price-sync path (snapshot -> Prisma apply).
import "dotenv/config";
import { makeClient } from "@/lib/db/make-client";
import { syncPrices } from "@worker/price-sync";

async function main() {
  const db = makeClient(process.env.DATABASE_URL_ADMIN ?? "file:./prisma/dev.db");
  const allowed = (process.env.ALLOWED_OUTBOUND_HOSTS ?? "deodap.in").split(",").map((s) => s.trim());
  const stats = await syncPrices(db, allowed);
  console.log(JSON.stringify(stats));
  await db.$disconnect();
}
main();
