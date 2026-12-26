// proxy.ts: nonce-based CSP and host routing - blueprint ch. 6.7 (Next.js 16).
// Generates a fresh nonce per request, sets the Content-Security-Policy header,
// and hides the admin from the public hostname (production: ADMIN_HOST set).
// SANDBOX: ADMIN_HOST is unset, so the admin is served on the same host but
// still behind login, noindex headers and the same CSP.
import { NextRequest, NextResponse } from "next/server";

const ADMIN_HOST = (process.env.ADMIN_HOST ?? "").toLowerCase();

// AI crawlers/agents have no business in the admin, the internal APIs or
// the affiliate redirector: the admin leaks nothing to them, bots hammering
// /admin or /go/ only ever see a 403, and no agent can "browse" behind the
// login. Public pages stay fully crawlable (SEO + GEO — see public/llms.txt).
// UA sniffing is a filter, NEVER the gate: auth stays the real lock.
const AI_AGENT =
  /gptbot|chatgpt-user|oai-searchbot|chatgpt-completion|claudebot|claude-web|anthropic-ai|claude-user|ccbot|google-extended|bytespider|baiduspider|sogou|yisou|perplexitybot|perplexity-user|amazonbot|applebot-extended|meta-externalagent|facebookaiagent|diffbot|omgili|omigliobot|youbot|cohere-ai|diffbot|imagesift|vecinitybot|timpibot|internet-archive/i;

function buildCsp(nonce: string, dev: boolean): string {
  // GA4 (only active when the owner saves a measurement ID in admin Settings):
  // gtag.js itself is nonce-approved in the layout; the beacons need
  // connect-src + img-src. Everything else stays locked down.
  const ga = "https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com";
  return [
    "default-src 'self'",
    // 'strict-dynamic' lets nonce-approved scripts load their own chunks.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    // inline style attributes are low risk here; scripts are the target
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: https://*.google-analytics.com`,
    "font-src 'self'",
    `connect-src 'self'${ga ? ` ${ga}` : ""}`,
    "frame-src https://challenges.cloudflare.com", // Turnstile widget (contact page only)
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
  ].join("; ");
}

export function proxy(req: NextRequest): NextResponse {
  const host = (req.headers.get("host") ?? "").toLowerCase();
  const { pathname } = req.nextUrl;
  const onAdminHost = ADMIN_HOST !== "" && host === ADMIN_HOST;

  // Guarded surface (admin + internal APIs + affiliate redirector):
  // answer AI agents with a bare 403 — nothing to read, nothing to probe.
  // robots.txt already disallows these paths; this makes it enforceable.
  const guarded =
    pathname.startsWith("/admin") || pathname.startsWith("/api") || pathname.startsWith("/go");
  if (guarded && AI_AGENT.test(req.headers.get("user-agent") ?? "")) {
    return new NextResponse(null, { status: 403 });
  }

  // The admin is invisible on the public hostname, and the admin hostname
  // serves nothing else. (Sandbox: ADMIN_HOST unset => both checks skip.)
  if (!onAdminHost && ADMIN_HOST !== "" && pathname.startsWith("/admin"))
    return new NextResponse(null, { status: 404 });
  if (onAdminHost && !pathname.startsWith("/admin")) {
    return pathname === "/"
      ? NextResponse.redirect(new URL("/admin", req.url))
      : new NextResponse(null, { status: 404 });
  }

  const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))));
  const csp = buildCsp(nonce, process.env.NODE_ENV === "development");

  const requestHeaders = new Headers(req.headers);
  // Next.js attaches it to its own inline scripts
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const res = NextResponse.next({ request: { headers: requestHeaders } });
  res.headers.set("Content-Security-Policy", csp);
  if (onAdminHost || pathname.startsWith("/admin")) {
    res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    res.headers.set("Cache-Control", "no-store");
  }
  return res;
}

export const config = {
  matcher: [
    {
      source: "/((?!_next/static|_next/image|favicon.ico|media/).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
