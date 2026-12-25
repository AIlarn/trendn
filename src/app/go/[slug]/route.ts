// The /go/[slug] redirect - blueprint ch. 8.3.
// Tracked, rate-limited, never an open redirect: the handler accepts only a
// slug; the destination always comes from the database and must pass the
// hostname allowlist again at redirect time, so even a poisoned database row
// cannot turn trendn.in into a phishing redirector for arbitrary sites.
import { after, NextResponse, type NextRequest } from "next/server";
import { dbPublic } from "@/lib/db/public";
import { webEnv } from "@/lib/env";
import { allOutboundHosts } from "@/lib/outbound";
import { hashIp } from "@/lib/security/crypto";
import { allow, clientIp, limiters } from "@/lib/security/ratelimit";

const BOT =
  /bot|crawl|spider|slurp|headless|curl|wget|python-requests|httpclient|preview|facebookexternalhit/i;
const PLACEMENTS = new Set(["hero", "decision", "sticky", "specs", "card", "related"]);
const NO_INDEX = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" } as const;
const gone = () => new NextResponse("Not found", { status: 404, headers: NO_INDEX });

export async function GET(req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  if (!/^[a-z0-9-]{1,100}$/.test(slug)) return gone();

  const env = webEnv();
  const h = req.headers;
  const ipH = hashIp(clientIp(h), env.IP_HASH_SECRET);
  if (!(await allow(limiters.go, ipH, true))) {
    return new NextResponse("Too many requests", {
      status: 429,
      headers: { ...NO_INDEX, "Retry-After": "60" },
    });
  }

  const link = await dbPublic.outboundLink.findFirst({
    where: { product: { slug, status: "PUBLISHED", isDemo: false } },
    select: { url: true, productId: true },
  });
  if (!link) return gone();

  let target: URL;
  try {
    target = new URL(link.url);
  } catch {
    return gone();
  }
  if (target.protocol !== "https:" || !(await allOutboundHosts(env)).includes(target.hostname.toLowerCase())) {
    // alert on this: data tampering or misconfig
    console.error(JSON.stringify({ evt: "outbound_blocked", slug }));
    return gone();
  }

  const p = req.nextUrl.searchParams.get("p") ?? "";
  const ua = h.get("user-agent") ?? "";

  await after(async () => {
    // log after the redirect is sent; never delay the visitor
    try {
      await dbPublic.clickEvent.createMany({
        data: [
          {
            productId: link.productId,
            ipHash: ipH,
            country: h.get("cf-ipcountry")?.slice(0, 2) ?? null,
            device: /mobile|android|iphone/i.test(ua) ? "mobile" : "desktop",
            referrerHost: (() => {
              try {
                return new URL(h.get("referer") ?? "").hostname;
              } catch {
                return null;
              }
            })(),
            placement: PLACEMENTS.has(p) ? p : null,
            isBot: BOT.test(ua) || ua === "",
          },
        ],
      });
    } catch {
      console.error(JSON.stringify({ evt: "click_log_failed" }));
    }
  });
  return NextResponse.redirect(target, { status: 302, headers: NO_INDEX });
}
