import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ProductCard } from "@/components/product-card";
import { Reveal } from "@/components/reveal";
import { SectionHeading } from "@/components/section-heading";
import { TrustStrip } from "@/components/trust-strip";
import { getByCategory, getCategories, getCategoryTiles } from "@/lib/data/products";
import { jsonLdProps } from "@/lib/seo/jsonld";
import { SITE_URL as SITE } from "@/lib/content/site";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const cat = (await getCategories()).find((c) => c.slug === slug);
  if (!cat) return { robots: { index: false } };
  return {
    title: cat.seoTitle,
    description: cat.seoDescription,
    alternates: { canonical: `/category/${cat.slug}` },
    openGraph: {
      type: "website",
      title: cat.seoTitle,
      description: cat.seoDescription,
      url: `${SITE}/category/${cat.slug}`,
      images: [{ url: "/og.png", width: 1200, height: 630 }],
    },
  };
}

export default async function CategoryPage({ params }: Params) {
  const { slug } = await params;
  const cats = await getCategories();
  const cat = cats.find((c) => c.slug === slug);
  if (!cat) notFound();
  const [products, tiles] = await Promise.all([getByCategory(slug), getCategoryTiles()]);

  return (
    <div>
      <section className="hero-glow grain relative overflow-hidden pb-24 pt-16 text-white sm:pb-32 sm:pt-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <nav aria-label="Breadcrumb" className="text-meta text-brand-100/70">
            <Link href="/" className="hover:text-white">Home</Link>
            <span aria-hidden="true" className="mx-1.5">/</span>
            <span aria-current="page">{cat.name}</span>
          </nav>
          <h1 className="gazette-rule gazette-rule-light mt-5 max-w-3xl border-t-0 border-b-[3px] pb-4 text-hero font-extrabold leading-[0.95] tracking-[-0.02em]">
            {cat.name}
          </h1>
          <div className="prose prose-invert mt-6 max-w-2xl prose-p:text-lede prose-p:leading-relaxed prose-p:text-brand-100/90">
            <Markdown remarkPlugins={[remarkGfm]} skipHtml>
              {cat.introMd}
            </Markdown>
          </div>
        </div>
      </section>

      <TrustStrip />

      <section aria-label={`Products in ${cat.name}`} className="cv-auto mx-auto max-w-6xl px-4 pt-[var(--spacing-section)] sm:px-6">
        <ol className="grid grid-cols-2 gap-4 sm:gap-6 sm:grid-cols-3 lg:grid-cols-4">
          {products.map((p, i) => (
            <Reveal key={p.id} delay={(i % 4) * 60} as="li">
              <ProductCard p={p} priority={i < 2} />
            </Reveal>
          ))}
        </ol>
        {products.length === 0 && (
          <p className="rounded-[var(--radius-card)] bg-brand-50 p-6 text-meta text-brand-900">
            This category is being refreshed. Check the full catalogue on the{" "}
            <Link href="/" className="font-bold underline underline-offset-4">home page</Link>.
          </p>
        )}
      </section>

      {tiles.filter((t) => t.slug !== slug).length > 0 ? (
        <section aria-labelledby="other-cats" className="mx-auto max-w-6xl px-4 pt-[var(--spacing-section)] sm:px-6">
          <SectionHeading id="other-cats" eyebrow="Keep browsing" title="Other categories" />
          <nav aria-label="Other categories" className="mt-8 flex flex-wrap gap-3">
            {tiles
              .filter((t) => t.slug !== slug)
              .map((t) => (
                <Link
                  key={t.slug}
                  href={`/category/${t.slug}`}
                  className="inline-flex min-h-12 items-center gap-2.5 rounded-full border border-brand-200 bg-white px-5 text-meta font-bold text-brand-900 shadow-hair transition duration-300 ease-out hover:-translate-y-0.5 hover:border-brand-500"
                >
                  {t.name}
                  <span className="tabular rounded-full bg-brand-50 px-2 py-0.5 text-micro font-bold text-brand-700">
                    {t.count}
                  </span>
                </Link>
              ))}
          </nav>
        </section>
      ) : null}

      <script
        type="application/ld+json"
        {...jsonLdProps({
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: `${cat.name} on trendn.in`,
          numberOfItems: products.length,
          itemListElement: products.map((p, i) => ({
            "@type": "ListItem",
            position: i + 1,
            url: `${SITE}/product/${p.slug}`,
            name: p.title,
          })),
        })}
      />
    </div>
  );
}
