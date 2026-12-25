// Trending engine - blueprint ch. 8.2 (real signals, explainable score).
// score = 100 x (w1*clicks + w2*momentum + w3*freshness + w4*editorial)
import { z } from "zod";
import type { PrismaClient } from "@/generated/prisma/client";

export const Weights = z
  .object({
    clicks: z.number(),
    momentum: z.number(),
    freshness: z.number(),
    editorial: z.number(),
  })
  .refine((w) => Math.abs(w.clicks + w.momentum + w.freshness + w.editorial - 1) < 1e-6, "weights must sum to 1");

export type Weights = z.infer<typeof Weights>;
export const DEFAULT_WEIGHTS: Weights = { clicks: 0.4, momentum: 0.2, freshness: 0.2, editorial: 0.2 };

const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));

type Row = { productId: string; uniq: number };

export async function rebuildTrending(db: PrismaClient, w: Weights = DEFAULT_WEIGHTS, now = new Date()) {
  const since = (ms: number) => new Date(now.getTime() - ms);

  const uniq = async (from: Date): Promise<Map<string, number>> => {
    // SANDBOX NOTE: SQLite stores booleans as 0/1; the production PostgreSQL
    // query uses "isBot" = false (blueprint ch. 8.2). The schema keeps
    // Prisma's default table names (no @@map) in this build.
    const rows = await db.$queryRaw<Row[]>`
      SELECT "productId", COUNT(DISTINCT "ipHash") AS uniq
      FROM "ClickEvent" WHERE ts >= ${from} AND "isBot" = 0 GROUP BY "productId"`;
    return new Map(rows.map((r) => [r.productId, Number(r.uniq)]));
  };

  const [c24, c7] = await Promise.all([uniq(since(86_400_000)), uniq(since(7 * 86_400_000))]);
  const products = await db.product.findMany({
    where: { status: "PUBLISHED", isDemo: false },
    select: { id: true, createdAt: true, editorialBoost: true },
  });

  const siteTotal7 = [...c7.values()].reduce((a, b) => a + b, 0);
  const cold = siteTotal7 < 200; // cold start: click data is not meaningful yet
  const maxLog = Math.max(1, ...[...c7.values()].map((v) => Math.log1p(v)));
  const today = new Date(now.toISOString().slice(0, 10));

  const ops = products.flatMap((p) => {
    const a = c7.get(p.id) ?? 0;
    const d = c24.get(p.id) ?? 0;
    const nClicks = Math.log1p(a) / maxLog;
    const momentum = clamp((d / Math.max(1, a / 7) - 1) / 2); // ratio 1 => 0, ratio 3 => 1
    const fresh = now.getTime() - p.createdAt.getTime() < 14 * 86_400_000 ? 1 : 0;
    const editorial = clamp(p.editorialBoost / 20);
    const score = cold
      ? 100 * (0.5 * fresh + 0.5 * editorial)
      : 100 * (w.clicks * nClicks + w.momentum * momentum + w.freshness * fresh + w.editorial * editorial);
    const reason = {
      mode: cold ? "cold" : "data",
      window: "7d",
      visitors7d: a,
      visitors24h: d,
      fresh: fresh === 1,
    };
    return [
      db.product.update({
        where: { id: p.id },
        data: { trendScore: Math.round(score * 10) / 10, trendReason: JSON.stringify(reason) },
      }),
      db.trendSnapshot.upsert({
        where: { productId_date: { productId: p.id, date: today } },
        create: {
          productId: p.id,
          date: today,
          score,
          clicks24h: d,
          clicks7d: a,
          supplierSignal: fresh,
          editorialBoost: p.editorialBoost,
        },
        update: {
          score,
          clicks24h: d,
          clicks7d: a,
          supplierSignal: fresh,
          editorialBoost: p.editorialBoost,
        },
      }),
    ];
  });
  await db.$transaction(ops);
  return { products: products.length, cold, siteTotal7 };
}
