import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Image from "next/image";
import { Accordion } from "@/components/accordion";
import { BentoCategory } from "@/components/bento-category";
import { ButtonLink } from "@/components/button";
import { HowWePick } from "@/components/how-we-pick";
import { ProductCard } from "@/components/product-card";
import { Reveal } from "@/components/reveal";
import { SectionHeading } from "@/components/section-heading";
import { GridSkeleton } from "@/components/skeleton";
import { TrustStrip } from "@/components/trust-strip";
import { getAllLive, getCategories, getCategoryTiles, getShowcase, getTrending, priceView } from "@/lib/data/products";
import { RECENT_COOKIE } from "@/app/go/[slug]/route";
import { HOME_FAQ, SITE, SITE_URL } from "@/lib/content/site";
import { jsonLdProps } from "@/lib/seo/jsonld";
import { faqLd, siteLd } from "@/lib/seo/schemas";
import { getFestivalTheme } from "@/lib/theme/preview";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

type SearchParams = Promise<{ cat?: string; band?: string }>;

const BANDS: Record<string, [number, number]> = {
  under500: [0, 50_000],
  "500to1500": [50_000, 150_000],
  over1500: [150_000, Number.MAX_SAFE_INTEGER],
};

/** Curated hero/banner stars — OUR real catalog photos, never stock models.
 *  Slugs resolve through getShowcase(); trending picks fill any gap. */
const HERO_SLUGS = [
  "glass-hand-and-dish-soap-pump-dispensers-with-tray-e5094",
  "customize-wall-mounted-stainless-steel-soap-dispenser-c84e1",
] as const;
const BANNER_SLUGS = [
  "wall-mounted-towel-rod-with-round-mounting-plates-and-allen-key-d2086",
  "liquid-soap-dispenser-bottle-with-press-pump-13dba",
] as const;

/** The hero: violet atelier panel, vertical rail nav, oversized serif
 *  headline, dark pill CTA, OUR product collage + rotating badge. */
async function Hero() {
  const [top, cats, festival, showcase] = await Promise.all([
    getTrending(5),
    getCategories(),
    getFestivalTheme(),
    getShowcase([...HERO_SLUGS]),
  ]);
  const headline = top[0];
  const heroA = showcase[0] ?? top[0];
  const heroB = showcase[1] ?? top[1];

  return (
    <section className="hero-glow relative overflow-hidden pb-20 pt-12 text-white sm:pb-28 sm:pt-16">
      {/* vertical rail nav — our left-edge section rail (an editorial device we kept) */}
      <nav
        aria-label="Hero quick nav"
        className="absolute bottom-24 left-5 top-28 z-10 hidden flex-col justify-between lg:flex"
      >
        <span aria-hidden="true" className="ml-2 h-10 w-px bg-white/30" />
        {(
          [
            ["New in", "/new"],
            ["Trending", "/trending"],
            ["Guides", "/guides"],
            ["About", "/about"],
          ] as const
        ).map(([label, href]) => (
          <Link
            key={href}
            href={href}
            className="text-micro font-medium tracking-[0.18em] text-white/70 transition hover:text-white [writing-mode:vertical-rl]"
          >
            {label}
          </Link>
        ))}
        <span aria-hidden="true" className="ml-2 h-10 w-px bg-white/30" />
      </nav>

      <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16 lg:pl-16">
        <div>
          {festival && (
            <p className="mb-5">
              <span className="inline-flex items-center gap-2.5 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-micro font-extrabold uppercase tracking-[0.18em] text-fest-accent">
                <span aria-hidden="true" className="fest-dot" />
                {festival.chip}
              </span>
            </p>
          )}
          <p className="kicker text-brand-200">Fresh picks this week</p>
          <h1 className="mt-5 text-hero font-black uppercase leading-[0.92] tracking-[-0.01em]">
            The upgraded home
            <span className="sr-only"> — trending home and kitchen picks from India, checked by humans.</span>
          </h1>
          <p className="mt-4 font-display text-[clamp(1.3rem,0.6rem+2vw,2rem)] italic leading-snug text-white/90">
            For every corner
          </p>
          <p className="mt-6 max-w-md text-lede leading-relaxed text-brand-100/90">
            We track what visitors actually click, explain each pick honestly &mdash; who it
            suits, who should skip it &mdash; and show prices only while they are fresh.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <ButtonLink href="#loved" variant="primary" className="uppercase tracking-[0.12em]">
              Shop the collection
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </ButtonLink>
            <ButtonLink href="/how-it-works" variant="ghostDark" className="uppercase tracking-[0.12em]">
              How we pick
            </ButtonLink>
          </div>
          <nav aria-label="Browse categories" className="mt-9 flex flex-wrap gap-2 lg:hidden">
            {cats.map((c) => (
              <Link
                key={c.slug}
                href={`/category/${c.slug}`}
                className="rounded-full border border-white/25 bg-white/10 px-3.5 py-2 text-micro font-bold text-white transition hover:border-white/60"
              >
                {c.name}
              </Link>
            ))}
          </nav>
        </div>

        {/* our product collage: main studio shot + editor's polaroid +
            rotating badge — real catalog photos, no stock model */}
        <div className="relative lg:pl-4">
          <div className="relative overflow-hidden rounded-[var(--radius-panel)] shadow-hero">
            {heroA?.images[0] ? (
              <Image
                src={heroA.images[0].url}
                alt={heroA.images[0].alt || heroA.title}
                width={heroA.images[0].width || 1000}
                height={heroA.images[0].height || 1250}
                priority
                sizes="(min-width:1024px) 44vw, 92vw"
                className="aspect-[4/5] w-full object-cover"
              />
            ) : (
              <div className="aspect-[4/5] w-full bg-brand-800" />
            )}
            {headline ? (
              <Link
                href={`/product/${headline.slug}`}
                className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-3 rounded-2xl bg-white/92 px-4 py-3 shadow-float transition hover:bg-white"
              >
                <span className="min-w-0">
                  <span className="kicker block text-brand-700">Pick no. 1</span>
                  <span className="mt-0.5 block line-clamp-2 font-display text-meta font-semibold leading-snug text-ink">
                    {headline.title}
                  </span>
                </span>
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-950 text-white">
                  <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12h13M13 6l6 6-6 6" />
                  </svg>
                </span>
              </Link>
            ) : null}
            {/* rotating circular badge — our honesty promise, pinned
                fully inside the photo's top-right so it can never clip */}
            <div
              aria-hidden="true"
              className="absolute right-4 top-4 z-10 size-24 text-white lg:size-28"
            >
              <div className="spin-slow h-full w-full">
                <svg viewBox="0 0 100 100" className="h-full w-full">
                  <defs>
                    <path id="badge-circle" d="M 50,50 m -38,0 a 38,38 0 1,1 76,0 a 38,38 0 1,1 -76,0" />
                  </defs>
                  <text className="fill-current text-[8.2px] font-medium uppercase tracking-[0.22em]">
                    <textPath href="#badge-circle">hand-checked picks • priced fresh daily • trendn.in •</textPath>
                  </text>
                </svg>
              </div>
              <span className="absolute inset-0 m-auto flex size-8 items-center justify-center rounded-full bg-white/15">
                <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              </span>
            </div>
          </div>

          {/* editor's polaroid — a second real product overlapping the
              collage's left edge, vertically centered: clear of the Pick
              no. 1 card (bottom) and the rotating badge (top-right) */}
          {heroB?.images[0] ? (
            <Link
              href={`/product/${heroB.slug}`}
              className="absolute -left-1 top-[22%] z-20 block w-[22%] max-w-[160px] -rotate-6 rounded-2xl bg-white p-2 pb-3 shadow-float transition hover:-rotate-2 sm:-left-6 sm:top-[38%] sm:w-[27%] lg:-left-9"
            >
              <Image
                src={heroB.images[0].url}
                alt={heroB.images[0].alt || heroB.title}
                width={heroB.images[0].width || 1000}
                height={heroB.images[0].height || 1250}
                sizes="(min-width:1024px) 18vw, 34vw"
                className="aspect-[4/5] w-full rounded-xl object-cover"
              />
              <span className="mt-2 block px-1 text-micro font-bold uppercase tracking-[0.14em] text-brand-700">
                Editor&rsquo;s pick
              </span>
            </Link>
          ) : null}

          {/* slide counter — circular arrows glide to the sections */}
          <div className="mt-10 flex items-center justify-end gap-4 lg:mt-6">
            <p className="tabular text-micro font-medium tracking-[0.3em] text-white/80">01 &mdash; 03</p>
            <span aria-hidden="true" className="h-px w-16 bg-white/40" />
            <Link
              href="#loved"
              aria-label="Go to most loved looks"
              className="flex size-11 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
            >
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M19 12H5M11 18l-6-6 6-6" />
              </svg>
            </Link>
            <Link
              href="#top10"
              aria-label="Go to top 10 picks"
              className="flex size-11 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
            >
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Most Loved Upgrades — four flat cards under a serif heading, our own
 *  home-goods voice (we sell upgrades, not "looks"). */
async function LovedLooks() {
  const top = await getTrending(4);
  return (
    <section id="loved" aria-labelledby="loved-h" className="mx-auto max-w-6xl px-4 pt-[var(--spacing-section)] sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="loved-h" className="font-display text-h2 font-semibold text-dark">
          Most loved upgrades
        </h2>
        <Link
          href="/trending"
          className="inline-flex items-center gap-2 text-micro font-bold uppercase tracking-[0.16em] text-brand-700 transition hover:text-brand-500"
        >
          View all
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </Link>
      </div>
      <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
        {top.map((p, i) => (
          <Reveal key={p.id} delay={i * 70} as="div">
            {/* no priority here: these sit below the hero fold — preloading
                them would steal bandwidth from the actual LCP image */}
            <ProductCard p={p} />
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/** THE FESTIVE EDIT — tall violet gradient editorial banner starring two
 *  real catalog products (stock model photo replaced). */
async function FestiveEdit() {
  const showcase = await getShowcase([...BANNER_SLUGS]);
  const main = showcase[0];
  const mini = showcase[1];
  const mainPrice = main ? priceView(main) : null;
  const miniPrice = mini ? priceView(mini) : null;
  return (
    <section aria-labelledby="edit-h" className="mx-auto max-w-6xl px-4 pt-[var(--spacing-section)] sm:px-6">
      <div className="hero-glow grain relative overflow-hidden rounded-[var(--radius-panel)]">
        <div className="grid items-center lg:grid-cols-[1.05fr_0.95fr]">
          <div className="p-8 text-white sm:p-12 lg:p-16">
            <p className="kicker text-brand-200">The seasonal edit</p>
            <h2 id="edit-h" className="mt-4 font-display text-[clamp(2rem,1rem+3vw,3.5rem)] font-black uppercase leading-[0.95]">
              The festive edit
            </h2>
            <p className="mt-5 max-w-sm font-display text-lede italic leading-relaxed text-white/90">
              Richer tones. Softer touches. A refined home.
            </p>
            <p className="mt-4 max-w-md text-meta leading-relaxed text-brand-100/85">
              A hand-picked floor of what India is actually buying this week &mdash; every
              price dated, every claim checked.
            </p>
            <ButtonLink href="/trending" variant="primary" className="mt-8 uppercase tracking-[0.12em]">
              Explore now
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </ButtonLink>
          </div>
          {/* product stage — the towel rod as the festive hero, with the
              Rs. 60 pump bottle polaroid overlapping its bottom-left corner
              (same polaroid language as the hero collage) */}
          <div className="relative flex items-center justify-center p-8 sm:p-10 lg:p-12">
            <div className="relative">
              {main?.images[0] ? (
                <Link
                  href={`/product/${main.slug}`}
                  className="group relative block w-[min(72vw,300px)]"
                >
                  <Image
                    src={main.images[0].url}
                    alt={main.images[0].alt || main.title}
                    width={main.images[0].width || 1000}
                    height={main.images[0].height || 1250}
                    sizes="(min-width:1024px) 30vw, 72vw"
                    className="aspect-[4/5] w-full rounded-[var(--radius-card)] object-cover shadow-float"
                  />
                  {/* live price chip — the honest-price USP, on the photo */}
                  <span className="absolute -right-3 top-6 rounded-full bg-white px-3.5 py-1.5 text-micro font-bold uppercase tracking-[0.08em] text-ink shadow-float">
                    {mainPrice?.show ? (
                      <>
                        {mainPrice.text}
                        <span className="ml-1.5 font-semibold text-brand-700">&middot; checked</span>
                      </>
                    ) : (
                      "Check live price"
                    )}
                  </span>
                </Link>
              ) : null}
              {mini?.images[0] ? (
                <Link
                  href={`/product/${mini.slug}`}
                  className="absolute -bottom-5 -left-5 z-10 block w-24 rotate-[5deg] rounded-xl bg-white p-1.5 pb-2 shadow-float transition hover:rotate-[2deg] sm:-left-8 sm:w-28"
                >
                  <Image
                    src={mini.images[0].url}
                    alt={mini.images[0].alt || mini.title}
                    width={mini.images[0].width || 1000}
                    height={mini.images[0].height || 1250}
                    sizes="(min-width:1024px) 12vw, 24vw"
                    className="aspect-[4/5] w-full rounded-lg object-cover"
                  />
                  <span className="mt-1 block text-center text-micro font-bold text-brand-800">
                    {miniPrice?.show ? miniPrice.text : "Festive steal"}
                  </span>
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** below-the-fold sections stream in with skeletons (no layout shift) */
async function BentoSection() {
  const tiles = await getCategoryTiles();
  return <BentoCategory tiles={tiles} />;
}

async function GridSection({ cat, band }: { cat?: string; band?: string }) {
  const [all, cats] = await Promise.all([getAllLive(), getCategories()]);
  const inBand = (p: (typeof all)[number]) => {
    if (!band || !BANDS[band]) return true;
    const [lo, hi] = BANDS[band]!;
    return p.priceMinor !== null && p.priceMinor >= lo && p.priceMinor < hi;
  };
  const grid = all.filter((p) => (!cat || p.category.slug === cat) && inBand(p));
  const capped = !cat && !band ? grid.slice(0, 12) : grid;
  const hidden = grid.length - capped.length;

  return (
    <>
      <form className="flex flex-wrap gap-2" aria-label="Filters">
        <label className="sr-only" htmlFor="cat">
          Category
        </label>
        <select
          id="cat"
          name="cat"
          defaultValue={cat ?? ""}
          className="select-pill min-h-12 rounded-full border border-brand-200 bg-white px-4 text-meta font-medium text-ink shadow-hair transition hover:border-brand-400"
        >
          <option value="">All categories</option>
          {cats.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
        <label className="sr-only" htmlFor="band">
          Price
        </label>
        <select
          id="band"
          name="band"
          defaultValue={band ?? ""}
          className="select-pill min-h-12 rounded-full border border-brand-200 bg-white px-4 text-meta font-medium text-ink shadow-hair transition hover:border-brand-400"
        >
          <option value="">Any price</option>
          <option value="under500">Under Rs. 500</option>
          <option value="500to1500">Rs. 500 - 1,500</option>
          <option value="over1500">Above Rs. 1,500</option>
        </select>
        <button
          type="submit"
          className="min-h-12 rounded-full border border-brand-600 px-5 text-meta font-bold uppercase tracking-[0.1em] text-brand-800 transition hover:border-brand-500 hover:bg-brand-50"
        >
          Apply
        </button>
      </form>
      <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
        {capped.map((p, i) => (
          <Reveal key={p.id} delay={(i % 4) * 60} as="div">
            <ProductCard p={p} />
          </Reveal>
        ))}
      </div>
      {hidden > 0 && (
        <div className="mt-10 flex justify-center">
          <ButtonLink href="/trending" variant="ghost">
            See all {grid.length} products
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </ButtonLink>
        </div>
      )}
      {grid.length === 0 && (
        <p className="mt-6 rounded-[var(--radius-card)] bg-brand-50 p-5 text-meta text-brand-900">
          Nothing in this filter yet. Try another combination.
        </p>
      )}
    </>
  );
}

export default async function Home({ searchParams }: { searchParams: SearchParams }) {
  const { cat, band } = await searchParams;
  const rail = await getTrending(10);

  // Affiliate memory — products the visitor recently tapped on /go, read
  // from the 180-day first-party cookie (public slugs only, no PII).
  // Showing them again makes the second tap go through a FRESH /go link,
  // which restarts the merchant's short affiliate window.
  const recentRaw = (await cookies()).get(RECENT_COOKIE)?.value ?? "";
  const recentSlugs = recentRaw.split(",").map((s) => s.trim()).filter((s) => /^[a-z0-9-]{1,100}$/.test(s)).slice(0, 4);
  const recent = recentSlugs.length ? await getShowcase(recentSlugs) : [];

  return (
    <div>
      <Hero />

      {recent.length > 0 && (
        <section
          id="recent"
          aria-labelledby="recent-h"
          className="mx-auto max-w-6xl px-4 pt-14 sm:px-6"
        >
          <SectionHeading
            id="recent-h"
            eyebrow="Pick up where you left off"
            title="Your recent picks"
            lede="Prices re-checked around the clock — tap through for today's live price."
          />
          <ul className="mt-8 grid grid-cols-2 gap-5 md:grid-cols-4">
            {recent.map((p) => (
              <li key={p.id} className="min-w-0">
                <ProductCard p={p} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Most Loved Upgrades — our trending four */}
      <LovedLooks />

      {/* THE FESTIVE EDIT — our seasonal banner, starring real catalog products */}
      <FestiveEdit />

      {/* service strip — delivery / returns / payments / human checks */}
      <div className="mt-[var(--spacing-section)]">
        <TrustStrip />
      </div>

      {/* Category tiles */}
      <section aria-labelledby="bento-h" className="cv-auto mx-auto max-w-6xl px-4 pt-[var(--spacing-section)] sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="bento-h" className="font-display text-h2 font-semibold text-dark">
            Shop by room
          </h2>
          <Link
            href="/trending"
            className="inline-flex items-center gap-2 text-micro font-bold uppercase tracking-[0.16em] text-brand-700 transition hover:text-brand-500"
          >
            View all
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </Link>
        </div>
        <div className="mt-8">
          <Suspense fallback={
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              <div className="skeleton aspect-[3/4]" />
              <div className="skeleton aspect-[3/4]" />
              <div className="skeleton aspect-[3/4]" />
            </div>
          }>
            <BentoSection />
          </Suspense>
        </div>
      </section>

      {/* Top 10 this week */}
      <section id="top10" aria-labelledby="top10-h" className="cv-auto mx-auto max-w-6xl px-4 pt-[var(--spacing-section)] sm:px-6">
        <SectionHeading
          id="top10-h"
          eyebrow="This week"
          title="Top 10 picks right now"
          lede="Fresh arrivals ranked in arrival order. Once visitors start clicking, the same list re-ranks itself by real click data — no supplier can buy a place here."
        />
        <ol className="rail mt-10 md:mt-12 md:grid md:grid-cols-4 md:gap-6 md:overflow-visible">
          {rail.map((p, i) => (
            <li
              key={p.id}
              className={`flex w-44 shrink-0 scroll-mt-24 sm:w-52 md:w-auto ${
                i >= 8 ? "md:col-span-2" : ""
              }`}
            >
              <div className="min-w-0 w-full flex-1 md:min-w-0">
                <ProductCard p={p} rank={i + 1} />
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* How we pick — the violet atelier panel */}
      <section aria-labelledby="how-h" className="cv-auto mt-[var(--spacing-section)]">
        <div className="hero-glow grain relative overflow-hidden py-[var(--spacing-section)] text-white">
          <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
            <SectionHeading
              id="how-h"
              eyebrow="The method"
              dark
              title="How we pick what trends"
              lede="Three rules, published in full on the how-it-works page. No exceptions, no paid placements."
            />
            <div className="mt-10">
              <HowWePick variant="dark" />
            </div>
          </div>
        </div>
      </section>

      {/* Everything trending */}
      <section id="grid" aria-labelledby="grid-h" className="cv-auto mx-auto max-w-6xl px-4 pt-[var(--spacing-section)] sm:px-6">
        <SectionHeading
          id="grid-h"
          eyebrow="Full catalogue"
          title="Everything on trendn.in"
          lede="Every hand-checked product, in arrival order until click data builds up."
        />
        <div className="mt-8">
          <Suspense fallback={<GridSkeleton n={8} />}>
            <GridSection cat={cat} band={band} />
          </Suspense>
        </div>
      </section>

      {/* FAQ */}
      <section aria-labelledby="faq-h" className="cv-auto mx-auto max-w-3xl px-4 pt-[var(--spacing-section)] sm:px-6">
        <SectionHeading id="faq-h" eyebrow="FAQ" title="Questions people ask" />
        <div className="mt-10">
          <Accordion items={HOME_FAQ.map((f) => ({ q: f.q, a: f.a }))} />
        </div>
      </section>

      <script type="application/ld+json" {...jsonLdProps(faqLd(HOME_FAQ))} />
      <script type="application/ld+json" {...jsonLdProps(siteLd(SITE_URL, SITE.name, SITE.description))} />
    </div>
  );
}
