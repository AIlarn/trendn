// Append-only audit log - blueprint ch. 6.6 / 11.5.
import "server-only";
import { dbAdmin } from "@/lib/db/admin";

export async function audit(e: {
  actor: string;
  action: string;
  entity: string;
  entityId?: string;
  diff?: unknown;
  ipHash?: string;
}): Promise<void> {
  await dbAdmin.auditLog.create({
    data: {
      actor: e.actor,
      action: e.action,
      entity: e.entity,
      entityId: e.entityId,
      diff: e.diff === undefined ? undefined : JSON.stringify(e.diff),
      ipHash: e.ipHash,
    },
  }); // admin_rw has INSERT only on audit_logs (production DB grants)
}
