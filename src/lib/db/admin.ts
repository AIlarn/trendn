// Admin database client - used by admin Server Actions and the worker.
// In production this connects as admin_rw; the audit_logs table stays
// append-only by privilege. Blueprint ch. 5.2 / 5.3.
import "server-only";
import { makeClient } from "./make-client";
import { webEnv } from "@/lib/env";

const h = globalThis as unknown as { __dbAdmin?: ReturnType<typeof makeClient> };

export const dbAdmin = (h.__dbAdmin ??= makeClient(webEnv().DATABASE_URL_ADMIN));
