// Verify the seeded admin credentials against the live DB hash.
import "dotenv/config";
import { makeClient } from "@/lib/db/make-client";
import { verifyPassword } from "@/lib/security/password";

async function main() {
  const db = makeClient(process.env.DATABASE_URL_ADMIN ?? "file:./prisma/dev.db");
  const u = await db.adminUser.findUnique({ where: { email: "admin@trendn.in" } });
  if (!u) {
    console.log("NO USER");
    process.exit(1);
  }
  const ok = await verifyPassword(u.passwordHash, "Trendn#Demo-2026");
  console.log("password Trendn#Demo-2026 valid:", ok);
  await db.$disconnect();
}
main();
