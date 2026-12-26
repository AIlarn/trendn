// Sitemap - blueprint ch. 10.3. Categories + statics + products, with
// lastmod where real timestamps exist.
import type { MetadataRoute } from "next";
import { getAllLive, getCategories } from "@/lib/data/products";
import { SITE_URL as SITE } from "@/lib/content/site";

// The sitemap is DB-driven (products/categories change with every import
// and cron price-sync), so it is rendered per request instead of being
// frozen at build time.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, cats] = await Promise.all([getAllLive(), getCategories()]);

  const statics: MetadataRoute.Sitemap = [
    { url: `${SITE}`, changeFrequency: "daily", priority: 1 },
    { url: `${SITE}/trending`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE}/new`, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE}/how-it-works`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE}/guides`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE}/guides/how-to-spot-a-good-deal`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE}/guides/buying-guide-kitchen-gadgets-under-1000`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE}/guides/why-we-show-prices-with-a-date`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE}/about`, changeFrequency: "yearly", priority: 0.5 },
    { url: `${SITE}/contact`, changeFrequency: "yearly", priority: 0.5 },
    { url: `${SITE}/editorial-policy`, changeFrequency: "yearly", priority: 0.5 },
    { url: `${SITE}/affiliate-disclosure`, changeFrequency: "yearly", priority: 0.4 },
    { url: `${SITE}/privacy-policy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE}/terms`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE}/disclaimer`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE}/cookie-policy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE}/shipping-returns`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE}/grievance`, changeFrequency: "yearly", priority: 0.3 },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = cats.map((c) => ({
    url: `${SITE}/category/${c.slug}`,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [
    ...statics,
    ...categoryRoutes,
    ...products.map((p) => ({
      url: `${SITE}/product/${p.slug}`,
      lastModified: p.publishedAt ?? undefined,
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
  ];
}
