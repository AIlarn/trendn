import type { Metadata } from "next";
import { ProductCard } from "@/components/product-card";
import { Reveal } from "@/components/reveal";
import { TrustStrip } from "@/components/trust-strip";
import { getNewest } from "@/lib/data/products";

export const metadata: Metadata = {
  title: "New picks",
  description: "The newest hand-checked products added to trendn.in, fresh out of human review.",
  alternates: { canonical: "/new" },
};

export default async function NewPage() {
  const newest = await getNewest(24);
  return (
    <div>
      <section className="hero-glow grain relative overflow-hidden pb-24 pt-16 text-white sm:pb-32 sm:pt-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="gazette-rule gazette-rule-light w-fit border-t-0 border-b-[3px] pb-2 text-micro font-bold uppercase tracking-[0.22em] text-brand-100">
            Just cleared human review
          </p>
          <h1 className="mt-7 max-w-3xl text-hero font-extrabold leading-[0.95] tracking-[-0.02em]">
            New <span className="accent-word">picks</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lede leading-relaxed text-brand-100/90">
            Fresh arrivals, newest first. While the site is young these carry a &lsquo;New pick&rsquo; badge
            instead of a click-based &lsquo;Trending&rsquo; one &mdash; honest social proof, never invented.
          </p>
        </div>
      </section>

      <TrustStrip />

      <section aria-label="Newest products" className="cv-auto mx-auto max-w-6xl px-4 pt-[var(--spacing-section)] sm:px-6">
        <ol className="grid grid-cols-2 gap-4 sm:gap-6 sm:grid-cols-3 lg:grid-cols-4">
          {newest.map((p, i) => (
            <Reveal key={p.id} delay={(i % 4) * 60} as="li">
              <ProductCard p={p} priority={i < 2} />
            </Reveal>
          ))}
        </ol>
      </section>
    </div>
  );
}
