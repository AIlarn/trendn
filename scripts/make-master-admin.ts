// Create/refresh the MASTER admin account (OWNER role, full console rights).
// Idempotent: upserts the user, resets lockout state, never touches other users.
// Usage: npx tsx scripts/make-master-admin.ts
import "dotenv/config";
import { makeClient } from "@/lib/db/make-client";
import { hashPassword, verifyPassword } from "@/lib/security/password";

const MASTER_EMAIL = "master@trendn.in";
const MASTER_PASSWORD = process.env.MASTER_ADMIN_PASSWORD ?? "Master@Trendn#2026";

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
  await db.$disconnect();
  if (!ok) process.exit(1);
}

main();
