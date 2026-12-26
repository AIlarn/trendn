import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Accordion } from "@/components/accordion";
import { CtaButton } from "@/components/cta-button";
import { DecisionPanel } from "@/components/decision-panel";
import { Gallery } from "@/components/gallery";
import { ProductCard } from "@/components/product-card";
import { Reveal } from "@/components/reveal";
import { SectionHeading } from "@/components/section-heading";
import { StickyCta } from "@/components/sticky-cta";
import { getProduct, getRelated, priceView, type ProsCons } from "@/lib/data/products";
import { jsonLdProps } from "@/lib/seo/jsonld";
import { breadcrumbLd, productLd } from "@/lib/seo/schemas";
import { SITE, SITE_URL as SITEURL } from "@/lib/content/site";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (!p) return { robots: { index: false } };

  const title = p.seoTitle ?? `${p.title}: honest review and price`;
  const description = p.seoDescription ?? p.hook;

  return {
    title,
    description,
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: {
      type: "website", // og:product is not a public OG type; "product" lives in JSON-LD below
      siteName: SITE.name,
      title,
      description,
      url: `${SITEURL}/product/${p.slug}`,
      images: p.images[0]
        ? [{ url: p.images[0].url.startsWith("http") ? p.images[0].url : `${SITEURL}${p.images[0].url}`, width: p.images[0].width, height: p.images[0].height, alt: p.images[0].alt }]
        : [{ url: "/og.png", width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

function ListCard({
  title,
  items,
  tone,
  icon,
}: {
  title: string;
  items: string[];
  tone: "mint" | "plain" | "tang";
  icon: "check" | "cross" | "arrow";
}) {
  const tones = {
    mint: "bg-brand-50",
    plain: "bg-white shadow-lift",
    tang: "bg-tang-50 border border-tang-100",
  } as const;
  const iconCls = {
    check: "text-brand-600",
    cross: "text-ink/55",
    arrow: "text-brand-700",
  } as const;
  return (
    <div className={`rounded-[var(--radius-card)] p-5 sm:p-6 ${tones[tone]}`}>
      <h3 className="flex items-center gap-2.5 text-body font-extrabold text-brand-950">
        <svg viewBox="0 0 24 24" className={`size-5 shrink-0 ${iconCls[icon]}`} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {icon === "check" && <path d="M5 13l4 4L19 7" />}
          {icon === "cross" && <path d="M6 6l12 12M18 6L6 18" />}
          {icon === "arrow" && <path d="M5 12h13M13 6l6 6-6 6" />}
        </svg>
        {title}
      </h3>
      <ul className="mt-4 space-y-2.5">
        {items.map((x) => (
          <li key={x} className="flex gap-2.5 text-meta leading-relaxed text-ink/85">
            <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-400" />
            {x}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default async function ProductPage({ params }: Params) {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (!p) notFound();

  const related = await getRelated(p.category.slug, p.id);
  const price = priceView(p);
  const pros = (p.prosCons ?? {}) as ProsCons;

  return (
    <article className="pb-28">
      {/* A. sticky gallery + B. sticky decision panel */}
      <div className="mx-auto grid max-w-6xl gap-8 px-4 pt-6 sm:px-6 sm:pt-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
        <nav aria-label="Breadcrumb" className="text-meta text-ink/70 lg:col-span-2">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li><Link href="/" className="hover:text-brand-700">Home</Link></li>
            <li aria-hidden="true" className="text-brand-300">/</li>
            <li><Link href={`/category/${p.category.slug}`} className="hover:text-brand-700">{p.category.name}</Link></li>
            <li aria-hidden="true" className="text-brand-300">/</li>
            <li aria-current="page" className="font-semibold text-ink/80">{p.title}</li>
          </ol>
        </nav>

        <section aria-label="Product photos" className="lg:sticky lg:top-24 lg:self-start">
          <Gallery images={p.images} title={p.title} />
        </section>

        <DecisionPanel p={p} ctaId="main-cta" />
      </div>

      {/* C. our take + D. who for/skip + E. pros/cons + G. FAQ */}
      <div className="mx-auto mt-[var(--spacing-section)] grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
        <div>
          <div className="editorial prose prose-rose max-w-none prose-headings:font-display prose-headings:tracking-tight prose-h2:text-h3 prose-h2:text-brand-950 prose-p:text-body prose-p:leading-relaxed prose-strong:text-brand-900 prose-li:text-meta">
            <Markdown remarkPlugins={[remarkGfm]} skipHtml>
              {p.descriptionMd}
            </Markdown>
          </div>

          {(pros.whoFor?.length || pros.whoShouldSkip?.length) ? (
            <div className="not-prose mt-10">
              <h2 className="text-h3 text-brand-950">Fit check</h2>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                {pros.whoFor?.length ? <ListCard title="Good fit if you" items={pros.whoFor} tone="mint" icon="check" /> : null}
                {pros.whoShouldSkip?.length ? <ListCard title="Skip it if you" items={pros.whoShouldSkip} tone="tang" icon="cross" /> : null}
              </div>
            </div>
          ) : null}

          {pros.pros?.length || pros.cons?.length ? (
            <div className="not-prose mt-10">
              <h2 className="text-h3 text-brand-950">Pros and cons</h2>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                {pros.pros?.length ? <ListCard title="Pros" items={pros.pros} tone="mint" icon="check" /> : null}
                {pros.cons?.length ? <ListCard title="Cons" items={pros.cons} tone="plain" icon="cross" /> : null}
              </div>
            </div>
          ) : null}
        </div>

        {/* F. specs + FAQ — the dark emerald rail */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="grain relative overflow-hidden rounded-[var(--radius-panel)] bg-brand-900 p-6 text-brand-50 shadow-float sm:p-8">
            <h2 className="relative font-display text-h3 font-extrabold text-white">Specifications</h2>
            <dl className="relative mt-6 divide-y divide-brand-700/50">
              {Object.entries(p.specs ?? {}).map(([k, v]) => (
                <div key={k} className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 py-3.5 text-meta">
                  <dt className="font-bold text-brand-200">{k}</dt>
                  <dd className="text-brand-50">{v}</dd>
                </div>
              ))}
              <div className="grid grid-cols-[auto_1fr] gap-x-6 py-3.5 text-meta">
                <dt className="font-bold text-brand-200">Availability</dt>
                <dd className="text-brand-50">{p.stock === "OUT_OF_STOCK" ? "Out of stock at last check" : "In stock at last check"}</dd>
              </div>
            </dl>
            <div className="relative mt-6">
              <CtaButton slug={p.slug} placement="specs" size="md" full />
            </div>
            <p className="relative mt-4 text-micro leading-relaxed text-brand-100/70">
              Specs are transcribed from the supplier listing. If a number matters to you, verify it on the
              partner page before ordering.
            </p>
          </div>

          {p.faq && p.faq.length > 0 ? (
            <div className="mt-8">
              <h2 className="text-h3 text-brand-950">Questions people ask</h2>
              <div className="mt-5">
                <Accordion items={p.faq.map((f) => ({ q: f.q, a: f.a }))} />
              </div>
            </div>
          ) : null}
        </aside>
      </div>

      {/* H. related */}
      {related.length > 0 ? (
        <section aria-labelledby="rel-h" className="cv-auto mx-auto mt-[var(--spacing-section)] max-w-6xl px-4 sm:px-6">
          <SectionHeading
            id="rel-h"
            eyebrow="Keep browsing"
            title={`More in ${p.category.name}`}
          />
          <div className="mt-10 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {related.map((r, i) => (
              <Reveal key={r.id} delay={i * 60} as="div">
                <ProductCard p={r} />
              </Reveal>
            ))}
          </div>
        </section>
      ) : null}

      {/* mobile sticky CTA after main CTA scrolls away */}
      <StickyCta
        href={`/go/${p.slug}?p=sticky`}
        price={price.show ? price.text : undefined}
        watchId="main-cta"
        title={p.title}
      />
      <script type="application/ld+json" {...jsonLdProps([breadcrumbLd(p, SITEURL), productLd(p, SITEURL)])} />
    </article>
  );
}
