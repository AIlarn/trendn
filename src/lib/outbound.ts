// Combined outbound host allowlist: the env allowlist (supplier hosts) plus
// the affiliate hosts the owner configures in the admin Settings screen.
// Both /go and the publish gates use this so an affiliate URL can never be
// blocked in one place and allowed in the other.
import "server-only";
import type { webEnv } from "@/lib/env";
import { getSiteIntegrations } from "@/lib/settings";

type Env = ReturnType<typeof webEnv>;

export async function allOutboundHosts(env: Env): Promise<string[]> {
  const base = env.ALLOWED_OUTBOUND_HOSTS.map((h) => h.toLowerCase());
  const { extraHosts } = await getSiteIntegrations();
  const extra = extraHosts
    .map((h) => h.trim().toLowerCase())
    .filter((h) => h.length > 3 && h.length < 254 && /^[a-z0-9.*-]+$/.test(h));
  return [...new Set([...base, ...extra])];
}

/** Pure host validation for form inputs (no DB read; used for fast feedback). */
export function isValidHostString(host: string): boolean {
  const h = host.trim().toLowerCase();
  return h.length > 3 && h.length < 254 && /^[a-z0-9.*-]+$/.test(h);
}
