// Rate limiting and client identification - blueprint ch. 6.5.
// SANDBOX ADAPTATION: the blueprint uses Upstash Redis (distributed sliding
// window). This sandbox has no Redis service, so an in-process sliding-window
// limiter with the same interface is used. In production swap this module for
// @upstash/ratelimit; every call site stays unchanged.
import "server-only";

export type Limiter = { n: number; windowMs: string };

const buckets = new Map<string, number[]>();

export const limiters = {
  login: { n: 5, windowMs: "15 m" },
  loginAccount: { n: 5, windowMs: "15 m" },
  contact: { n: 3, windowMs: "1 h" },
  go: { n: 30, windowMs: "1 m" },
} as const satisfies Record<string, Limiter>;

const windowOf = (w: string): number => {
  const m = /^(\d+)\s*(s|m|h)$/.exec(w);
  if (!m) return 60_000;
  const n = Number(m[1]);
  return m[2] === "s" ? n * 1000 : m[2] === "m" ? n * 60_000 : n * 3_600_000;
};

/** failOpen=false for security-critical paths (login); true for
 * availability-critical (redirects). */
export async function allow(l: Limiter, key: string, failOpen: boolean): Promise<boolean> {
  try {
    const now = Date.now();
    const win = windowOf(l.windowMs);
    const k = `${l.n}/${l.windowMs}:${key}`;
    const arr = (buckets.get(k) ?? []).filter((t) => now - t < win);
    if (arr.length >= l.n) {
      buckets.set(k, arr);
      return false;
    }
    arr.push(now);
    buckets.set(k, arr);
    if (buckets.size > 5_000) buckets.clear(); // crude bound for a single process
    return true;
  } catch {
    return failOpen;
  }
}

/** Trust cf-connecting-ip ONLY because the origin accepts traffic from
 * Cloudflare exclusively (production). Locally fall back to x-forwarded-for. */
export function clientIp(h: Headers): string {
  return (
    h.get("cf-connecting-ip") ??
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "0.0.0.0"
  );
}
