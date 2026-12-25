"use server";

// Login Server Action - blueprint ch. 6.6 (single step: password + TOTP).
// SANDBOX ADAPTATION: the demo owner is seeded WITHOUT a TOTP secret, so the
// code field is optional when (and only when) no second factor is enrolled.
// The moment a factor is enrolled on the Security screen, the code becomes
// mandatory - exactly the production rule.
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { dbAdmin } from "@/lib/db/admin";
import { webEnv } from "@/lib/env";
import { decrypt, hashIp, sha256Hex } from "@/lib/security/crypto";
import { burnVerifyTime, verifyPassword } from "@/lib/security/password";
import { allow, clientIp, limiters } from "@/lib/security/ratelimit";
import { createSession } from "@/lib/security/session";
import { assertCloudflareAccess } from "@/lib/security/dal";
import { verifyTotp } from "@/lib/security/totp";
import { audit } from "@/lib/security/audit";

const schema = z.object({
  email: z.email().max(254).transform((s) => s.toLowerCase()),
  password: z.string().min(1).max(128),
  code: z
    .string()
    .regex(/^(\d{6})?$/)
    .default(""),
});
export type LoginState = { error?: string; needsCode?: boolean };
const GENERIC: LoginState = { error: "Invalid credentials." }; // identical for every failure cause

export async function loginAction(_prev: LoginState, form: FormData): Promise<LoginState> {
  await assertCloudflareAccess();

  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return GENERIC;
  const { email, password, code } = parsed.data;
  const env = webEnv();

  const ipH = hashIp(clientIp(await headers()), env.IP_HASH_SECRET);

  if (
    !(await allow(limiters.login, ipH, false)) ||
    !(await allow(limiters.loginAccount, sha256Hex(email), false))
  ) {
    return { error: "Too many attempts. Try again later." };
  }

  const user = await dbAdmin.adminUser.findUnique({ where: { email } });
  const locked = user?.lockedUntil && user.lockedUntil > new Date();
  if (!user || user.disabled || locked) {
    await burnVerifyTime(password);
    return GENERIC;
  }

  const okPw = await verifyPassword(user.passwordHash, password);

  // TOTP: mandatory when enrolled, inert when not (sandbox demo bootstrap).
  let okTotp = true;
  let step: number | null = null;
  if (user.totpSecretEnc) {
    okTotp = false;
    if (code.length === 6) {
      step = verifyTotp(decrypt(user.totpSecretEnc, env.ENCRYPTION_KEY, `totp:${user.id}`), code);
      okTotp = step !== null && (user.totpLastStep === null || step > user.totpLastStep);
    }
  }

  if (!okPw || !okTotp) {
    const failed = user.failedAttempts + 1;
    await dbAdmin.adminUser.update({
      where: { id: user.id },
      data: { failedAttempts: failed, lockedUntil: failed >= 8 ? new Date(Date.now() + 15 * 60_000) : null },
    });
    await audit({
      actor: user.id,
      action: "login.failed",
      entity: "admin_user",
      entityId: user.id,
      ipHash: ipH,
    });
    return GENERIC;
  }
  await dbAdmin.adminUser.update({
    where: { id: user.id },
    data: { failedAttempts: 0, lockedUntil: null, totpLastStep: step, lastLoginAt: new Date() },
  });
  await createSession(user.id, ipH);
  await audit({
    actor: user.id,
    action: "login.ok",
    entity: "admin_user",
    entityId: user.id,
    ipHash: ipH,
  });
  redirect("/admin"); // redirect() throws by design; keep it last
}
