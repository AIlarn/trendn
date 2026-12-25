// Turnstile verification - blueprint ch. 6.8.
// SANDBOX ADAPTATION: when TURNSTILE_SECRET_KEY is not configured the form
// relies on the honeypot + rate limit + Zod validation, and the widget is not
// rendered. In production the key is required and verification fails closed.
import "server-only";
import { webEnv } from "@/lib/env";

export const turnstileConfigured = () => Boolean(webEnv().TURNSTILE_SECRET_KEY);

export async function verifyTurnstile(token: string, ip: string): Promise<boolean> {
  const secret = webEnv().TURNSTILE_SECRET_KEY;
  if (!secret) return true; // sandbox: no keys configured
  if (!token || token.length > 2048) return false;
  const body = new URLSearchParams({
    secret,
    response: token,
    remoteip: ip,
  });
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(4_000),
      cache: "no-store",
    });
    if (!r.ok) return false;
    return ((await r.json()) as { success?: boolean }).success === true;
  } catch {
    return false; // fail closed
  }
}
