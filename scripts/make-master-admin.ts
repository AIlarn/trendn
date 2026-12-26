// Create/refresh the MASTER admin account (OWNER role, full console rights).
// Idempotent: upserts the user, resets lockout state, never touches other users.
// SECURITY: no hardcoded default password — set MASTER_ADMIN_PASSWORD, or a
// random one is generated and printed ONCE (the old demo default shipped in
// a public repo and must never be used again).
// Usage: MASTER_ADMIN_PASSWORD='...' npx tsx scripts/make-master-admin.ts
import "dotenv/config";
import { randomBytes } from "node:crypto";
import { makeClient } from "@/lib/db/make-client";
import { hashPassword, verifyPassword } from "@/lib/security/password";

const MASTER_EMAIL = "master@trendn.in";
const FROM_ENV = process.env.MASTER_ADMIN_PASSWORD ?? "";
if (FROM_ENV && FROM_ENV.length < 14) {
  console.error("MASTER_ADMIN_PASSWORD must be at least 14 characters.");
  process.exit(1);
}
const MASTER_PASSWORD = FROM_ENV || randomBytes(18).toString("base64url");

async function main() {
  const db = makeClient(process.env.DATABASE_URL_ADMIN ?? "file:./prisma/dev.db");
  const passwordHash = await hashPassword(MASTER_PASSWORD);

  const existing = await db.adminUser.findUnique({ where: { email: MASTER_EMAIL } });
  const user = existing
    ? await db.adminUser.update({
        where: { id: existing.id },
        data: {
          role: "OWNER",
          passwordHash,
          disabled: false,
          failedAttempts: 0,
          lockedUntil: null,
          totpSecretEnc: null,
          totpLastStep: null,
        },
      })
    : await db.adminUser.create({
        data: {
          email: MASTER_EMAIL,
          role: "OWNER",
          passwordHash,
          failedAttempts: 0,
        },
      });

  const ok = await verifyPassword(user.passwordHash, MASTER_PASSWORD);
  console.log("master admin upserted:", MASTER_EMAIL, "role:", user.role, "password verifies:", ok);
  if (!FROM_ENV) {
    console.log("\nGenerated password (save it NOW, shown only once):");
    console.log("  " + MASTER_PASSWORD);
  }
  await db.$disconnect();
  if (!ok) process.exit(1);
}

main();
