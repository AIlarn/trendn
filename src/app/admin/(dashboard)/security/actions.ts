"use server";

// Owner credential management - blueprint ch. 6.6. The Security screen lets
// the signed-in admin rotate the account password (Argon2id) and, for the
// OWNER, disable the seeded demo account before going live. There is no
// password reset by email: the master account is recovered with
// scripts/make-master-admin.ts run against the database.
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { dbAdmin } from "@/lib/db/admin";
import { webEnv } from "@/lib/env";
import { hashIp } from "@/lib/security/crypto";
import { audit } from "@/lib/security/audit";
import { hashPassword, newPasswordSchema, verifyPassword } from "@/lib/security/password";
import { clientIp } from "@/lib/security/ratelimit";
import { requireAdmin, requireOwner } from "@/lib/security/dal";

// The demo owner created by the local seed. Production uses master@trendn.in;
// the demo login must not stay usable on a live site.
const DEMO_EMAIL = "admin@trendn.in";

const schema = z.object({
  current: z.string().min(1).max(128),
  next: newPasswordSchema, // >= 14 chars, cap stops hash-DoS
  confirm: z.string().min(1).max(128),
});

export type PasswordState = { error?: string; ok?: boolean };

export async function changePasswordAction(
  _prev: PasswordState,
  formData: FormData,
): Promise<PasswordState> {
  const s = await requireAdmin();
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: "New password must be at least 14 characters." };
  }
  const { current, next, confirm } = parsed.data;
  if (next !== confirm) return { error: "The two new passwords do not match." };
  if (next === current) return { error: "The new password must be different from the current one." };

  const user = await dbAdmin.adminUser.findUnique({ where: { id: s.user.id } });
  if (!user || !(await verifyPassword(user.passwordHash, current))) {
    return { error: "Current password is not correct." };
  }

  await dbAdmin.adminUser.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(next) },
  });
  // Revoke every OTHER session; this browser stays signed in.
  await dbAdmin.adminSession.deleteMany({
    where: { userId: user.id, NOT: { id: s.sessionId } },
  });
  await audit({
    actor: user.id,
    action: "password.changed",
    entity: "admin_user",
    entityId: user.id,
    ipHash: hashIp(clientIp(await headers()), webEnv().IP_HASH_SECRET),
  });
  revalidatePath("/admin/security");
  return { ok: true };
}

/** OWNER only: disable the seeded demo account (README: disable before going
 * live). Idempotent; revokes the demo account's sessions. Can never target
 * the account you are signed in with. */
export async function disableDemoAdminAction(): Promise<void> {
  const s = await requireOwner();
  const demo = await dbAdmin.adminUser.findUnique({ where: { email: DEMO_EMAIL } });
  if (!demo || demo.disabled || demo.id === s.user.id) {
    revalidatePath("/admin/security");
    return;
  }
  await dbAdmin.adminUser.update({
    where: { id: demo.id },
    data: { disabled: true, failedAttempts: 0, lockedUntil: null },
  });
  await dbAdmin.adminSession.deleteMany({ where: { userId: demo.id } });
  await audit({
    actor: s.user.id,
    action: "admin_user.disabled",
    entity: "admin_user",
    entityId: demo.id,
    ipHash: hashIp(clientIp(await headers()), webEnv().IP_HASH_SECRET),
  });
  revalidatePath("/admin/security");
}
