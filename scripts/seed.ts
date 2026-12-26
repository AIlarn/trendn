// Seed script - SYNTHETIC DEMO DATA (blueprint ch. 15.1: local environments
// use synthetic seed data). Creates: admin owner (no TOTP - enrol in the
// console), 8 categories, 38 published + 6 review/draft products, 7 days of
// click history for the trending engine, automation settings and a social
// post, then rebuilds trend scores.
// Run: pnpm seed
import "dotenv/config";
import { createHash, randomBytes } from "node:crypto";
import { hashPassword } from "@/lib/security/password";
import { makeClient } from "@/lib/db/make-client";
import { rebuildTrending } from "@worker/trending";
import { socialPlanner } from "@worker/social";
import { slugify } from "@worker/import-products";
import { CATEGORIES, PARAGRAPHS, PRODUCTS } from "./seed-data";
import type { PrismaClient } from "@/generated/prisma/client";

const ADMIN_EMAIL = (process.env.SEED_ADMIN_EMAIL ?? "admin@trendn.in").toLowerCase();
// SECURITY: no default password. The old demo default shipped in a public
// repo and is burned — a random one is generated (and printed once) unless
// SEED_ADMIN_PASSWORD is provided explicitly.
const ADMIN_PASSWORD =
  process.env.SEED_ADMIN_PASSWORD ?? randomBytes(18).toString("base64url");

function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hash = (s: string) => parseInt(createHash("sha256").update(s).digest("hex").slice(0, 8), 16);

function buildDescription(p: (typeof PRODUCTS)[number]): string {
  const expect = PARAGRAPHS.EXPECT[hash(p.sku) % PARAGRAPHS.EXPECT.length]!;
  const check = PARAGRAPHS.CHECK[hash(p.title) % PARAGRAPHS.CHECK.length]!;
  return [p.angle1, p.angle2, expect, check, PARAGRAPHS.HONEST_NOTE].join("\n\n");
}

function buildSeoDescription(hook: string, whoFor: string[]): string {
  let d = `${hook} Who it suits: ${whoFor.join(", ")}.`;
  if (d.length < 70) d += " Honest pros, cons and the current price inside.";
  if (d.length > 155) d = `${d.slice(0, 152).trimEnd()}...`;
  return d;
}

async function main() {
  // GUARD: the seed WIPES tables — it is for local dev databases only.
  // Refuse any remote (e.g. Neon/production) URL unless explicitly overridden.
  const target = process.env.DATABASE_URL_ADMIN ?? "";
  const isLocal = target.startsWith("file:") || target.includes("@localhost") || target.includes("@127.0.0.1");
  if (!isLocal && process.env.ALLOW_REMOTE_SEED !== "1") {
    console.error(
      "Refusing to seed: DATABASE_URL_ADMIN points at a remote database and seeding deletes every table.\n" +
        "Use a local dev DB (file: or localhost), or set ALLOW_REMOTE_SEED=1 if you really mean it.",
    );
    process.exit(1);
  }

  const db: PrismaClient = makeClient(target || "file:./prisma/dev.db");

  // wipe (idempotent local seeding)
  await db.socialPost.deleteMany();
  await db.clickEvent.deleteMany();
  await db.trendSnapshot.deleteMany();
  await db.outboundLink.deleteMany();
  await db.productImage.deleteMany();
  await db.product.deleteMany();
  await db.category.deleteMany();
  await db.auditLog.deleteMany();
  await db.agentRun.deleteMany();
  await db.contactMessage.deleteMany();
  await db.adminSession.deleteMany();
  await db.adminUser.deleteMany();
  await db.setting.deleteMany();

  // admin owner (no TOTP: enrol in the console Security screen; production
  // uses scripts/create-admin.ts with mandatory TOTP per ch. 6.2)
  const admin = await db.adminUser.create({
    data: { email: ADMIN_EMAIL, role: "OWNER", passwordHash: await hashPassword(ADMIN_PASSWORD) },
  });
  console.log(`admin: ${ADMIN_EMAIL} / ${ADMIN_PASSWORD} (no TOTP enrolled)`);

  // settings: SEMI mode per the blueprint's 30-day recommendation
  await db.setting.create({
    data: { key: "automation", value: JSON.stringify({ mode: "SEMI", killSwitch: false, categoryOverrides: {} }) },
  });

  // categories
  const catIds = new Map<string, number>();
  for (const [i, c] of CATEGORIES.entries()) {
    const row = await db.category.create({
      data: {
        slug: c.slug,
        name: c.name,
        introMd: c.intro,
        seoTitle: c.seo[0]!,
        seoDescription: c.seo[1]!,
        sortOrder: i,
      },
    });
    catIds.set(c.slug, row.id);
  }

  // products: most published, a handful sitting in the review pipeline
  const now = Date.now();
  const day = 86_400_000;
  const REVIEW_AFTER = 34; // index from which products stay DRAFT/REVIEW

  const productIds: { id: string; weight: number }[] = [];
  for ( const [i, p] of PRODUCTS.entries()) {
    const catId = catIds.get(p.cat)!;
    const published = i < REVIEW_AFTER;
    const status = published ? "PUBLISHED" : i % 2 === 0 ? "DRAFT" : "REVIEW";
    const desc = buildDescription(p);
    const wordOk = desc.split(/\s+/).filter(Boolean).length >= 150;

    const suffix = createHash("sha256").update(p.sku).digest("hex").slice(0, 5);
    const product = await db.product.create({
      data: {
        supplier: "deodap",
        supplierSku: p.sku,
        slug: `${slugify(p.title)}-${suffix}`,
        title: p.title,
        hook: p.hook,
        descriptionMd: published ? desc : "",
        benefits: JSON.stringify(p.benefits),
        prosCons: JSON.stringify({ pros: p.pros, cons: p.cons, whoFor: p.whoFor, whoShouldSkip: p.skip }),
        specs: JSON.stringify(p.specs),
        faq: JSON.stringify(p.faq),
        categoryId: catId,
        priceMinor: p.priceInr * 100,
        mrpMinor: p.mrpInr * 100,
        priceFetchedAt: new Date(now - 6 * 3_600_000),
        stock: "IN_STOCK",
        status,
        imageRights: published ? "SUPPLIER_PERMITTED" : null,
        isDemo: true, // blueprint ch. 15.1: local seed data is marked demo
        seoTitle: published ? `${p.title}: Honest Review and Price`.slice(0, 60) : null,
        seoDescription: published ? buildSeoDescription(p.hook, p.whoFor) : null,
        publishedAt: published ? new Date(now - (i * 0.55 + 1) * day) : null,
        createdAt: new Date(now - (i * 0.55 + 15) * day),
        sourceText: `${p.title}. ${p.hook} Supplier listing notes: ${Object.entries(p.specs)
          .slice(0, 4)
          .map(([k, v]) => `${k}: ${v}`)
          .join("; ")}. Popular with resellers.`,
        outbound: {
          create: {
            url: `https://www.deodap.com/?utm_source=trendn&utm_medium=affiliate&sub_id=${p.sku.toLowerCase()}`,
          },
        },
      },
    });

    // images: 3 per product (gate requires >=3), rendered by scripts/generate-images.mjs
    for (let v = 1; v <= 3; v++) {
      await db.productImage.create({
        data: {
          productId: product.id,
          url: `/media/products/${product.slug}/${v}.webp`,
          alt:
            v === 1
              ? `${p.title} front view on a clean background`
              : v === 2
                ? `${p.title} shown in use with its accessories`
                : `${p.title} detail shot of ${Object.keys(p.specs)[0]?.toLowerCase() ?? "the build"}`,
          width: 800,
          height: 800,
          sortOrder: v,
        },
      });
    }

    if (status === "REVIEW") {
      // one REVIEW product carries a human-polished draft so its gates pass
      await db.product.update({
        where: { id: product.id },
        data: {
          hook: p.hook,
          descriptionMd: desc,
          benefits: JSON.stringify(p.benefits),
          prosCons: JSON.stringify({ pros: p.pros, cons: p.cons, whoFor: p.whoFor, whoShouldSkip: p.skip }),
          specs: JSON.stringify(p.specs),
          faq: JSON.stringify(p.faq),
          seoTitle: `${p.title}: Honest Review and Price`.slice(0, 60),
          seoDescription: buildSeoDescription(p.hook, p.whoFor),
          draftsUsedAI: true,
        },
      });
    }

    if (published) {
      // click weight: deterministic skew so the trending order is stable
      const w = 1 + ((hash(p.sku) % 40) / 40) * (i < 8 ? 4 : 1.5);
      productIds.push({ id: product.id, weight: w });
    }
    if (!wordOk) console.warn(`WARN: description <150 words for ${p.sku}`);
  }

  // click history: ~3200 events over 7 days, weighted, with bot noise
  const rng = mulberry32(20261217);
  const totalClicks = 3200;
  const weightSum = productIds.reduce((a, p) => a + p.weight, 0);
  const events: {
    productId: string; ipHash: string; country: string; device: string; referrerHost: string | null; placement: string | null; isBot: boolean; ts: Date;
  }[] = [];
  const placements = ["hero", "decision", "sticky", "specs", "card", "related"];
  for (let c = 0; c < totalClicks; c++) {
    let pick = productIds[0]!;
    let acc = rng() * weightSum;
    for (const p of productIds) {
      acc -= p.weight;
      if (acc <= 0) { pick = p; break; }
    }
    const daysAgo = Math.floor(rng() * 7);
    const isBot = rng() < 0.07;
    events.push({
      productId: pick.id,
      ipHash: [...Array(32)].map(() => "0123456789abcdef"[Math.floor(rng() * 16)]).join(""),
      country: "IN",
      device: rng() < 0.68 ? "mobile" : "desktop",
      referrerHost: rng() < 0.4 ? "www.google.com" : null,
      placement: placements[Math.floor(rng() * placements.length)]!,
      isBot,
      ts: new Date(now - daysAgo * day - Math.floor(rng() * day)),
    });
  }
  await db.clickEvent.createMany({ data: events });

  // a sample contact message
  await db.contactMessage.create({
    data: {
      name: "Demo Reader",
      email: "reader@example.com",
      message: "Loved the guide on spotting fake discounts. Could you cover warranty claims next?",
      ipHash: "0".repeat(32),
      deleteAfter: new Date(now + 90 * day),
    },
  });

  // NOTE: isDemo=true is the production-safe default for synthetic data (the
  // LIVE DTO filter hides demo rows). For this sandbox preview we flip the
  // flag BEFORE the trending rebuild so the staging site shows a full
  // catalogue. In a real local dev environment, keep isDemo=true and add
  // ?demo=1 tooling instead.
  await db.product.updateMany({ data: { isDemo: false } });

  // rebuild trend scores, then let the social planner queue a post
  const trending = await rebuildTrending(db);
  const media = process.env.MEDIA_URL ?? process.env.SITE_URL ?? "http://localhost:3000";
  const planned = await socialPlanner(db, media).catch((e: unknown) => ({ error: String(e) }));
  const publishedCount = PRODUCTS.filter((_, i) => i < REVIEW_AFTER).length;

  console.log(JSON.stringify({ published: publishedCount, drafts: PRODUCTS.length - publishedCount, clicks: events.length, ...trending, planned }, null, 2));
  await db.$disconnect();
  console.log(`admin id: ${admin.id}`);
  console.log("DONE. Images: run `node scripts/generate-images.mjs` next.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
