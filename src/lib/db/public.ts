// Public (web) database client - read-mostly. Blueprint ch. 5.2.
// In production this connects as the web_ro role (SELECT on public columns,
// INSERT-only on click_events / contact_messages). In this sandbox the same
// guarantees are enforced by the DTO layer in src/lib/data/*.
import "server-only";
import { makeClient } from "./make-client";
import { webEnv } from "@/lib/env";

const g = globalThis as unknown as { __dbPublic?: ReturnType<typeof makeClient> };

export const dbPublic = (g.__dbPublic ??= makeClient(webEnv().DATABASE_URL_PUBLIC));
