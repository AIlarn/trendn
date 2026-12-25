// import-deodap.ts — replace synthetic demo catalog with the real DeoDap
// catalog built by scripts/build-catalog.mjs (data/deodap-catalog.json).
// Old demo products + categories are removed (synthetic seed data, blueprint
// ch. 15.1); admin users, sessions, settings and audit logs are untouched.
// Run: pnpm tsx scripts/import-deodap.ts
import "dotenv/config";
import { makeClient } from "@/lib/db/make-client";
import { CATS } from "./build-catalog-meta";
import type { PrismaClient } from "@/generated/prisma/client";
import fs from "node:fs";

type CatalogProduct = {
  slug: string;
  supplierSku: string;
  title: string;
  hook: string;
  descriptionMd: string;
  benefits: string[];
  prosCons: { pros: string[]; cons: string[]; whoFor: string[]; whoShouldSkip: string[] };
  specs: Record<string, string>;
  faq: [string, string][];
  category: string;
  priceMinor: number | null;
  mrpMinor: number | null;
  stock: string;
  outboundUrl: string;
  discount: number;
  images: { url: string; alt: string; width: number; height: number; sortOrder: number }[];
};

const CATEGORY_CONTENT: Record<string, { name: string; introMd: string; seoTitle: string; seoDescription: string }> = {
  bathroom: {
    name: "Bathroom & Fixtures",
    introMd:
      "Wall-mounted dispensers, towel rods, mats and holders that fix the classic Indian bathroom problems: wet counters, towels on doors and soap sliding everywhere. Every price here is checked against the supplier listing, and each page tells you honestly who the piece suits and what to measure before you drill.",
    seoTitle: "Trending bathroom fixtures and accessories in India",
    seoDescription:
      "Hand-checked bathroom accessories trending on trendn.in: soap dispensers, towel rods, mats and storage. Honest pros, cons and fresh prices only.",
  },
  kitchen: {
    name: "Kitchen",
    introMd:
      "Dustbins, dispensers, kettles and the small daily-workhorse items for Indian kitchens. We rank them by real visitor clicks, show prices only when they are fresh, and call out what a budget price honestly buys you.",
    seoTitle: "Trending kitchen products in India, honestly ranked",
    seoDescription:
      "Trending kitchen picks on trendn.in — dustbins, dispensers, kettles and more. Ranked by real clicks with honest pros, cons and fresh prices.",
  },
  home: {
    name: "Home & Storage",
    introMd:
      "Hangers, racks, shelves and small upgrades that quietly fix daily annoyisms around the house. Nothing life-changing — just useful things at honest prices, with the dimensions and load limits spelled out before you buy.",
    seoTitle: "Trending home storage and organisation picks in India",
    seoDescription:
      "Trending home and storage products on trendn.in: hangers, racks, shelves and decor. Real click ranking, honest reviews, fresh prices.",
  },
  hotel: {
    name: "Hotel & Guest Supplies",
    introMd:
      "Slippers, toiletry kits and guest-room supplies priced for hosts, homestays and travel kits. These are single-use or per-guest purchases by design — we say so plainly instead of pretending they are lifetime buys.",
    seoTitle: "Hotel and guest supplies for homestays and hosts",
    seoDescription:
      "Guest-room supplies trending on trendn.in: slippers, toiletry kits and host essentials. Honest pricing for hosts, ranked by real clicks.",
  },
  appliances: {
    name: "Appliances",
    introMd:
      "Compact appliances for hostels, PG rooms and first flats. At this price band the honest trade-off is light-duty motors and lighter builds — our pages tell you exactly where that trade-off bites before you spend.",
    seoTitle: "Trending compact home appliances in India",
    seoDescription:
      "Trending compact appliances on trendn.in — washers, irons and cleaning tools. Real click data, honest light-duty caveats, fresh prices.",
  },
  beauty: {
    name: "Beauty & Wellness",
    introMd:
      "Hair dryers, stylers and massagers in the value band. We separate what the listing claims from what a budget motor honestly delivers, and every page links straight to the live price at the seller.",
    seoTitle: "Trending beauty and wellness gadgets in India",
    seoDescription:
      "Trending beauty and wellness gadgets on trendn.in: dryers, stylers, massagers. Ranked by real clicks with honest pros and cons.",
  },
};

async function main() {
  const db: PrismaClient = makeClient(process.env.DATABASE_URL_ADMIN ?? "file:./prisma/dev.db");
  const catalog: CatalogProduct[] = JSON.parse(fs.readFileSync("data/deodap-catalog.json", "utf8"));
  const now = Date.now();

  // 1) wipe synthetic demo catalog (admin users/settings untouched)
  await db.socialPost.deleteMany();
  await db.clickEvent.deleteMany();
  await db.trendSnapshot.deleteMany();
  await db.outboundLink.deleteMany();
  await db.productImage.deleteMany();
  await db.product.deleteMany();
  await db.category.deleteMany();
  console.log("cleared demo catalog");

  // 2) categories
  const catIds = new Map<string, number>();
  for (const c of CATS) {
    const meta = CATEGORY_CONTENT[c.slug]!;
    const row = await db.category.create({
      data: {
        slug: c.slug,
        name: meta.name,
        introMd: meta.introMd,
        seoTitle: meta.seoTitle,
        seoDescription: meta.seoDescription,
        sortOrder: c.sortOrder,
      },
    });
    catIds.set(c.slug, row.id);
  }
  console.log(`created ${catIds.size} categories`);

  // 3) products (idempotent, honest cold-start trend state)
  let i = 0;
  for (const p of catalog) {
    const publishedAt = new Date(now - i * 37 * 60 * 1000); // staggered arrival order
    await db.product.create({
      data: {
        slug: p.slug,
        supplier: "deodap",
        supplierSku: p.supplierSku,
        sourceText: p.descriptionMd.slice(0, 2000),
        title: p.title,
        hook: p.hook,
        descriptionMd: p.descriptionMd,
        benefits: JSON.stringify(p.benefits),
        prosCons: JSON.stringify(p.prosCons),
        specs: JSON.stringify(p.specs),
        faq: JSON.stringify(p.faq),
        categoryId: catIds.get(p.category)!,
        priceMinor: p.priceMinor,
        mrpMinor: p.mrpMinor,
        currency: "INR",
        priceFetchedAt: new Date(now),
        stock: p.stock,
        status: "PUBLISHED",
        imageRights: "SUPPLIER_PERMITTED",
        isDemo: false,
        trendScore: 0,
        trendReason: JSON.stringify({ mode: "cold", fresh: true }),
        editorialBoost: 0,
        seoTitle: `${p.title}: honest review, price and who it suits`,
        seoDescription: `${p.hook.slice(0, 155)}`,
        publishedAt,
        draftsUsedAI: true,
        images: {
          create: p.images.map((im) => ({
            url: im.url,
            alt: im.alt,
            width: im.width,
            height: im.height,
            sortOrder: im.sortOrder,
          })),
        },
        outbound: { create: { url: p.outboundUrl } },
      },
    });
    i++;
  }
  console.log(`imported ${i} products`);

  const counts = await db.product.groupBy({ by: ["categoryId"], _count: { _all: true } });
  const names = [...catIds.entries()].map(([slug, id]) => {
    const c = counts.find((x) => x.categoryId === id);
    return `${slug}: ${c?._count._all ?? 0}`;
  });
  console.log(names.join(" | "));
  console.log("DONE");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});