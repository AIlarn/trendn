import type { Metadata } from "next";
import Link from "next/link";
import { ProductCard } from "@/components/product-card";
import { Reveal } from "@/components/reveal";
import { TrustStrip } from "@/components/trust-strip";
import { getAllLive } from "@/lib/data/products";
import { jsonLdProps } from "@/lib/seo/jsonld";
import { SITE_URL as SITE } from "@/lib/content/site";

export const metadata: Metadata = {
  title: "Trending now",
  description:
    "Every hand-checked trending product on trendn.in right now, ranked by real visitor clicks, momentum, freshness and editorial picks.",
  alternates: { canonical: "/trending" },
};

export default async function TrendingPage() {
  const all = await getAllLive();
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Trending now on trendn.in",
    numberOfItems: all.length,
    itemListElement: all.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: `${SITE}/product/${p.slug}`,
      name: p.title,
    })),
  };
  return (
    <div>
      <section className="hero-glow grain relative overflow-hidden pb-24 pt-16 text-white sm:pb-32 sm:pt-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="gazette-rule gazette-rule-light w-fit border-t-0 border-b-[3px] pb-2 text-micro font-bold uppercase tracking-[0.22em] text-brand-100">
            Live ranking &mdash; the honest index
          </p>
          <h1 className="mt-7 max-w-3xl text-hero font-extrabold leading-[0.95] tracking-[-0.02em]">
            Trending <span className="accent-word">now</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lede leading-relaxed text-brand-100/90">
            Ranked by our trend score: unique visitor clicks over 7 days (log-scaled), 24-hour momentum,
            freshness and a small editorial boost. New picks appear in arrival order until real click data
            builds up &mdash; the basis is printed on every product page, and the full formula is public on{" "}
            <Link href="/how-it-works" className="underline underline-offset-4 hover:text-white">
              how it works
            </Link>
            .
          </p>
        </div>
      </section>

      <TrustStrip />

      <section aria-label="All trending products" className="cv-auto mx-auto max-w-6xl px-4 pt-[var(--spacing-section)] sm:px-6">
        <ol className="grid grid-cols-2 gap-4 sm:gap-6 sm:grid-cols-3 lg:grid-cols-4">
          {all.map((p, i) => (
            <Reveal key={p.id} delay={(i % 4) * 60} as="li">
              <ProductCard p={p} rank={i < 10 ? i + 1 : undefined} priority={i < 2} />
            </Reveal>
          ))}
        </ol>
      </section>

      <script type="application/ld+json" {...jsonLdProps(itemList)} />
    </div>
  );
}
