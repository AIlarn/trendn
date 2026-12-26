import type { NextConfig } from "next";

// Security headers per blueprint ch. 4.3. The nonce-based CSP is added per
// request in src/proxy.ts; these are the static ones.
const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }, // add 'preload' later
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // our images/fonts are only ever loaded by our own origin
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
];

// Browser caching for catalog media (public/media/**, served verbatim by
// Vercel with `max-age=0` otherwise — GTmetrix flags it on every run).
// File names are stable per product, so: 1 day fresh + 7 days SWR is safe
// and keeps a replaced photo from sticking for a year.
const mediaCache = [
  { key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" },
];

// The sandbox preview is served through the space-z.ai gateway (an fcapp.run
// reverse proxy); set SANDBOX_GATEWAY=1 only in the sandbox .env.
const sandboxGateway = process.env.SANDBOX_GATEWAY === "1";

const config: NextConfig = {
  poweredByHeader: false, // do not advertise the framework
  reactStrictMode: true,
  productionBrowserSourceMaps: false, // do not ship source maps publicly
  allowedDevOrigins: ["preview-chat-46ed53a5-47d3-4674-a6b5-7b9b3f1dc9eb.space-z.ai"],
  experimental: {
    // The sandbox preview reaches this app through the space-z.ai gateway
    // (an fcapp.run reverse proxy). The gateway rewrites Host/x-forwarded-host
    // to its internal hostname while the browser Origin stays on the public
    // preview host, which trips Next's Server Actions CSRF origin check and
    // kills every form POST (admin login, contact) with a 500. Wildcard
    // origins are officially supported for exactly this reverse-proxy case.
    // SECURITY: the wildcards are compiled in ONLY when SANDBOX_GATEWAY=1
    // (set exclusively in the sandbox .env). A production/Vercel build never
    // defines it, so shipped builds keep the tight localhost-only list;
    // production requests are same-origin and pass the default check anyway.
    serverActions: {
      allowedOrigins: sandboxGateway
        ? [
            "preview-chat-46ed53a5-47d3-4674-a6b5-7b9b3f1dc9eb.space-z.ai",
            "*.space-z.ai",
            "*.fcapp.run",
            "localhost:3000",
            "127.0.0.1:3000",
            "localhost:3001",
          ]
        : ["localhost:3000", "127.0.0.1:3000", "localhost:3001"],
    },
  },
  images: {
    formats: ["image/avif", "image/webp"],
    // In production the media host is https://media.trendn.in; this sandbox
    // serves media from the same origin (/media/... in public/).
    remotePatterns: [],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // catalog media + brand assets: cached at the edge and in the browser
      { source: "/media/:path*", headers: mediaCache },
      { source: "/:file(og.png|icon-192.png|icon-512.png|robots.txt|llms.txt)", headers: mediaCache },
    ];
  },
};

export default config;
