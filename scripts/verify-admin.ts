// Verify an admin credential against the live DB hash.
// Usage: npx tsx scripts/verify-admin.ts '<email>' '<password>'
// (or omit both to just check the demo account exists; the password is never
// hardcoded — the old demo default shipped in a public repo and is burned.)
import "dotenv/config";
import { makeClient } from "@/lib/db/make-client";
import { verifyPassword } from "@/lib/security/password";

const email = (process.argv[2] ?? "admin@trendn.in").toLowerCase();
const pw = process.argv[3] ?? "";

async function main() {
  const db = makeClient(process.env.DATABASE_URL_ADMIN ?? "file:./prisma/dev.db");
  const u = await db.adminUser.findUnique({ where: { email } });
  if (!u) {
    console.log("NO USER:", email);
    process.exit(1);
  }
  console.log(`user ${email}: disabled=${u.disabled} locked=${Boolean(u.lockedUntil && u.lockedUntil > new Date())}`);
  if (!pw) {
    console.log("password check skipped — pass the password as the 2nd argument");
  } else {
    console.log("password valid:", await verifyPassword(u.passwordHash, pw));
  }
  await db.$disconnect();
}
main();
