// Data-access layer - blueprint ch. 6.4.
// Every admin read and write starts with requireAdmin(). The proxy and layout
// are convenience, not security: layouts do not re-run on every navigation or
// action, and actions can be invoked directly.
import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { webEnv } from "@/lib/env";
import { readSession } from "./session";

let jwks: ReturnType<typeof createRemoteJWKSet> | undefined;

/** Defence in depth: the request must carry a valid Cloudflare Access JWT for
 * OUR application. If someone finds the origin IP or misconfigures a rule,
 * the app itself still refuses. SANDBOX: skipped when CF_ACCESS_* is unset. */
export async function assertCloudflareAccess(): Promise<void> {
  const env = webEnv();
  if (process.env.NODE_ENV !== "production" || !env.CF_ACCESS_TEAM_DOMAIN || !env.CF_ACCESS_AUD) return;
  jwks ??= createRemoteJWKSet(new URL(`https://${env.CF_ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs`));
  const token = (await headers()).get("cf-access-jwt-assertion");
  if (!token) notFound(); // 404, not 403: do not confirm the admin exists
  try {
    await jwtVerify(token, jwks, {
      issuer: `https://${env.CF_ACCESS_TEAM_DOMAIN}`,
      audience: env.CF_ACCESS_AUD,
    });
  } catch {
    notFound();
  }
}

export const requireAdmin = cache(async () => {
  await assertCloudflareAccess();
  const s = await readSession();
  if (!s) redirect("/admin/login");
  return s;
});

export async function requireOwner() {
  const s = await requireAdmin();
  if (s.user.role !== "OWNER") notFound();
  return s;
}
