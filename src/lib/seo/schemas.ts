// Structured data helpers - blueprint ch. 10.2.
// No AggregateRating, no Review: we do not hold verifiable reviews. Offer only
// when the price is fresh.
import type { ProductDetail } from "@/lib/data/products";
import { priceView } from "@/lib/data/products";

export const breadcrumbLd = (p: ProductDetail, site: string) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: site },
    { "@type": "ListItem", position: 2, name: p.category.name, item: `${site}/category/${p.category.slug}` },
    { "@type": "ListItem", position: 3, name: p.title, item: `${site}/product/${p.slug}` },
  ],
});

export function productLd(p: ProductDetail, site: string) {
  const price = priceView(p);
  const abs = (u: string) => (u.startsWith("http") ? u : `${site}${u}`);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.title,
    description: p.seoDescription ?? p.hook,
    image: p.images.map((i) => abs(i.url)),
    url: `${site}/product/${p.slug}`,
    ...(price.show && p.priceMinor
      ? {
          offers: {
            "@type": "Offer",
            priceCurrency: "INR",
            price: (p.priceMinor / 100).toFixed(2),
            availability:
              p.stock === "OUT_OF_STOCK" ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
            url: `${site}/product/${p.slug}`,
          },
        }
      : {}),
  };
}

/** site-level identity: WebSite + Organization, one graph on the homepage */
export const siteLd = (site: string, name: string, description: string) => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${site}/#website`,
      url: site,
      name,
      description,
      inLanguage: "en-IN",
      publisher: { "@id": `${site}/#organization` },
    },
    {
      "@type": "Organization",
      "@id": `${site}/#organization`,
      url: site,
      name,
      logo: { "@type": "ImageObject", url: `${site}/icon.svg` },
      description:
        "trendn.in is an honest product discovery index for Indian shoppers: rankings built from real visitor clicks, human-checked pages, fresh prices only.",
    },
  ],
});

export const faqLd = (faq: { q: string; a: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faq.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
});
