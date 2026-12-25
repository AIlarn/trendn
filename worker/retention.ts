// Retention jobs - blueprint ch. 5.4 / 11.4 (privacy by design).
import type { PrismaClient } from "@/generated/prisma/client";

export async function retention(db: PrismaClient) {
  const now = new Date();
  const day = 86_400_000;
  const [msgs, clicks, sessions, runs] = await Promise.all([
    db.contactMessage.deleteMany({ where: { deleteAfter: { lt: now } } }),
    db.clickEvent.deleteMany({ where: { ts: { lt: new Date(now.getTime() - 395 * day) } } }),
    db.adminSession.deleteMany({ where: { expiresAt: { lt: now } } }),
    db.agentRun.deleteMany({ where: { startedAt: { lt: new Date(now.getTime() - 90 * day) } } }),
  ]);
  return {
    contactMessages: msgs.count,
    clickEvents: clicks.count,
    sessions: sessions.count,
    agentRuns: runs.count,
  };
}
