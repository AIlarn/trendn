// DTO queries - blueprint ch. 8.1. Public pages never call
// prisma.product.findMany() freely; they call named functions that select an
// explicit field list (production web_ro role could not read more anyway).
// JSON-string columns (SQLite adaptation) are parsed exactly here, nowhere else.
import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { dbPublic } from "@/lib/db/public";
import { memo } from "./memo";

const LIVE: Prisma.ProductWhereInput = { status: "PUBLISHED", isDemo: false };

const CARD = {
  id: true,
  slug: true,
  title: true,
  priceMinor: true,
  mrpMinor: true,
  priceFetchedAt: true,
  trendScore: true,
  trendReason: true,
  publishedAt: true,
  createdAt: true,
  images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true, alt: true, width: true, height: true } },
  category: { select: { slug: true, name: true } },
} satisfies Prisma.ProductSelect;

const DETAIL = {
  ...CARD,
  hook: true,
  benefits: true,
  descriptionMd: true,
  prosCons: true,
  specs: true,
  faq: true,
  stock: true,
  seoTitle: true,
  seoDescription: true,
  updatedAt: true,
  images: { orderBy: { sortOrder: "asc" }, select: { url: true, alt: true, width: true, height: true } },
} satisfies Prisma.ProductSelect;

export type ProductCard = Omit<
  Prisma.ProductGetPayload<{ select: typeof CARD }>,
  "trendReason"
> & {
  trendReason: TrendReason;
};
export type TrendReason = {
  mode?: string;
  window?: string;
  visitors7d?: number;
  visitors24h?: number;
  fresh?: boolean;
} | null;

export type ProsCons = { pros?: string[]; cons?: string[]; whoFor?: string[]; whoShouldSkip?: string[] };
export type Faq = { q: string; a: string }[];
export type ProductDetail = Omit<
  Prisma.ProductGetPayload<{ select: typeof DETAIL }>,
  "benefits" | "prosCons" | "specs" | "faq" | "trendReason"
> & {
  benefits: string[];
  prosCons: ProsCons | null;
  specs: Record<string, string> | null;
  faq: Faq | null;
  trendReason: TrendReason;
};

const parseCard = (p: Prisma.ProductGetPayload<{ select: typeof CARD }>): ProductCard => ({
  ...p,
  trendReason: p.trendReason ? (JSON.parse(p.trendReason) as TrendReason) : null,
});

const parseDetail = (p: Prisma.ProductGetPayload<{ select: typeof DETAIL }>): ProductDetail => ({
  ...p,
  benefits: JSON.parse(p.benefits || "[]") as string[],
  trendReason: p.trendReason ? (JSON.parse(p.trendReason) as TrendReason) : null,
  prosCons: p.prosCons ? (JSON.parse(p.prosCons) as ProsCons) : null,
  specs: p.specs ? (JSON.parse(p.specs) as Record<string, string>) : null,
  faq: p.faq ? (JSON.parse(p.faq) as Faq) : null,
});

export const getTrending = (limit = 12) =>
  memo(`trend:${limit}`, 60_000, async () =>
    (
      await dbPublic.product.findMany({
        where: LIVE,
        orderBy: [{ trendScore: "desc" }, { publishedAt: "desc" }],
        take: limit,
        select: CARD,
      })
    ).map(parseCard),
  );

export const getAllLive = () =>
  memo("all", 60_000, async () =>
    (
      await dbPublic.product.findMany({
        where: LIVE,
        orderBy: { trendScore: "desc" },
        select: CARD,
      })
    ).map(parseCard),
  );

export const getNewest = (n = 8) =>
  memo(`new:${n}`, 60_000, async () =>
    (
      await dbPublic.product.findMany({
        where: LIVE,
        orderBy: { publishedAt: "desc" },
        take: n,
        select: CARD,
      })
    ).map(parseCard),
  );

export const getProduct = (slug: string) =>
  memo(`p:${slug}`, 60_000, async () => {
    const p = await dbPublic.product.findFirst({ where: { ...LIVE, slug }, select: DETAIL });
    return p ? parseDetail(p) : null;
  });

/** Editorial showcases (hero collage, festive banner) — curated by slug so the
 *  homepage always stars OUR real catalog photos, degrading gracefully to
 *  nothing (caller falls back to trending) if a slug stops resolving. */
export const getShowcase = (slugs: string[]) =>
  memo(`show:${slugs.join(",")}`, 300_000, async () => {
    const found = await dbPublic.product.findMany({
      where: { ...LIVE, slug: { in: slugs } },
      select: CARD,
    });
    const by = new Map(found.map((p) => [p.slug, parseCard(p)]));
    return slugs.map((s) => by.get(s)).filter((p): p is ProductCard => Boolean(p));
  });

export async function getRelated(categorySlug: string, excludeId: string, n = 4) {
  return memo(`rel:${categorySlug}:${excludeId}`, 120_000, async () =>
    (
      await dbPublic.product.findMany({
        where: { ...LIVE, id: { not: excludeId }, category: { slug: categorySlug } },
        orderBy: { trendScore: "desc" },
        take: n,
        select: CARD,
      })
    ).map(parseCard),
  );
}

export type CategoryInfo = {
  slug: string;
  name: string;
  introMd: string;
  seoTitle: string;
  seoDescription: string;
};

export type CategoryTile = {
  slug: string;
  name: string;
  count: number;
  images: { url: string; alt: string; width: number; height: number }[];
};

/** bento tiles: one photo collage row per category, live products only */
export const getCategoryTiles = () =>
  memo("catTiles", 120_000, async () => {
    const cats = await dbPublic.category.findMany({
      orderBy: { sortOrder: "asc" },
      select: {
        id: true,
        slug: true,
        name: true,
        products: {
          where: LIVE,
          orderBy: [{ trendScore: "desc" }, { publishedAt: "desc" }],
          take: 3,
          select: {
            images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true, alt: true, width: true, height: true } },
          },
        },
      },
    });
    const counts = await dbPublic.product.groupBy({ by: ["categoryId"], where: LIVE, _count: { _all: true } });
    return cats
      .map((c) => ({
        slug: c.slug,
        name: c.name,
        count: counts.find((x) => x.categoryId === c.id)?._count._all ?? 0,
        images: c.products.flatMap((p) => p.images),
      }))
      .filter((c) => c.count > 0 && c.images.length > 0);
  });

export const getCategories = () =>
  memo("cats", 120_000, async () =>
    dbPublic.category.findMany({
      orderBy: { sortOrder: "asc" },
      select: {
        slug: true,
        name: true,
        introMd: true,
        seoTitle: true,
        seoDescription: true,
        products: { where: LIVE, select: { id: true } },
      },
    }),
  );

export const getByCategory = (slug: string) =>
  memo(`cat:${slug}`, 60_000, async () =>
    (
      await dbPublic.product.findMany({
        where: { ...LIVE, category: { slug } },
        orderBy: { trendScore: "desc" },
        select: CARD,
      })
    ).map(parseCard),
  );

/** Show a price only when it is fresh (< 72h). Otherwise ask the visitor to
 * check the partner page. */
export function priceView(
  p: { priceMinor: number | null; priceFetchedAt: Date | null },
  now = Date.now(),
) {
  const fresh =
    p.priceMinor !== null &&
    p.priceFetchedAt !== null &&
    now - p.priceFetchedAt.getTime() < 72 * 3_600_000;
  return fresh
    ? {
        show: true as const,
        text: new Intl.NumberFormat("en-IN", {
          style: "currency",
          currency: "INR",
          maximumFractionDigits: 0,
        }).format(p.priceMinor! / 100),
        asOf: p.priceFetchedAt!,
      }
    : { show: false as const };
}
