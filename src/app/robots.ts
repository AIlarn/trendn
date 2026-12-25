// robots - blueprint ch. 10.3. /go/ is disallowed (tracked redirects); the
// admin host returns 404 on the public host in production, so listing it here
// is unnecessary and would advertise its existence.
import type { MetadataRoute } from "next";

const SITE = process.env.SITE_URL ?? "https://trendn.in";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/go/", "/admin", "/api/"] }],
    sitemap: `${SITE}/sitemap.xml`,
  };
}
