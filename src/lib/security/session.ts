// Sessions (opaque token, hashed at rest) - blueprint ch. 6.3.
// The cookie holds a random 256-bit token. The database stores only its
// SHA-256, so a database leak does not yield usable sessions. Sessions expire
// after 30 minutes idle and 12 hours absolute; a new token is issued on every
// login (prevents fixation).
import "server-only";
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { sha256Hex } from "./crypto";
import { dbAdmin } from "@/lib/db/admin";

const IDLE_MS = 30 * 60_000;
const PROD = process.env.NODE_ENV === "production";
const COOKIE = PROD ? "__Host-tn_sess" : "tn_sess"; // __Host- => Secure, Path=/, no Domain
const ABSOLUTE_MS = 12 * 3_600_000;

export async function createSession(userId: string, ipHash: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const now = Date.now();
  await dbAdmin.adminSession.create({
    data: {
      userId,
      tokenHash: sha256Hex(token),
      ipHash,
      lastSeenAt: new Date(now),
      expiresAt: new Date(now + ABSOLUTE_MS),
    },
  });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: PROD,
    sameSite: "strict",
    path: "/",
    maxAge: ABSOLUTE_MS / 1000,
  });
}

export type AdminSessionInfo = {
  sessionId: string;
  user: { id: string; email: string; role: "OWNER" | "EDITOR"; totpEnrolled: boolean };
};

export async function readSession(): Promise<AdminSessionInfo | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || token.length > 64) return null;
  const s = await dbAdmin.adminSession.findUnique({
    where: { tokenHash: sha256Hex(token) },
    include: { user: true },
  });
  if (!s || s.user.disabled) return null;
  const now = Date.now();
  if (s.expiresAt.getTime() <= now || now - s.lastSeenAt.getTime() > IDLE_MS) {
    await dbAdmin.adminSession.delete({ where: { id: s.id } }).catch(() => undefined);
    return null;
  }
  if (now - s.lastSeenAt.getTime() > 60_000) {
    // throttle writes
    await dbAdmin.adminSession.update({ where: { id: s.id }, data: { lastSeenAt: new Date(now) } });
  }
  return {
    sessionId: s.id,
    user: { id: s.user.id, email: s.user.email, role: s.user.role as "OWNER" | "EDITOR", totpEnrolled: s.user.totpSecretEnc !== null },
  };
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await dbAdmin.adminSession.deleteMany({ where: { tokenHash: sha256Hex(token) } });
  jar.delete(COOKIE);
}
