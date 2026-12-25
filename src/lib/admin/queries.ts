// Admin data queries (server-side). Every caller is behind requireAdmin().
import "server-only";
import { dbAdmin } from "@/lib/db/admin";
import { webEnv } from "@/lib/env";
import { evaluateGates } from "@/lib/gates/gates";
import { allOutboundHosts } from "@/lib/outbound";
import type { ProductStatus } from "@/lib/model-kinds";

export type AdminProductView = {
  id: string;
  slug: string;
  title: string;
  hook: string;
  status: string;
  supplier: string;
  supplierSku: string;
  category: { name: string; slug: string };
  priceMinor: number | null;
  mrpMinor: number | null;
  stock: string;
  trendScore: number;
  editorialBoost: number;
  imageRights: string | null;
  imageCount: number;
  outboundHost: string | null;
  clicksTotal: number;
  clicks7: number;
  gate: { ok: boolean; reasons: string[] };
  draftsUsedAI: boolean;
  updatedAt: Date;
};

export async function getAdminProducts(status?: ProductStatus): Promise<AdminProductView[]> {
  const rows = await dbAdmin.product.findMany({
    where: status ? { status } : undefined,
    orderBy: [{ status: "asc" }, { trendScore: "desc" }],
    include: { category: true, images: { select: { alt: true } }, outbound: true },
    take: 200,
  });
  const env = webEnv();
  const hosts = await allOutboundHosts(env);
  const since7 = new Date(Date.now() - 7 * 86_400_000);
  const [clickTotals, clickWeeks] = await Promise.all([
    dbAdmin.clickEvent.groupBy({ by: ["productId"], where: { isBot: false }, _count: { productId: true } }),
    dbAdmin.clickEvent.groupBy({
      by: ["productId"],
      where: { isBot: false, ts: { gte: since7 } },
      _count: { productId: true },
    }),
  ]);
  const totalMap = new Map(clickTotals.map((c) => [c.productId, c._count.productId]));
  const weekMap = new Map(clickWeeks.map((c) => [c.productId, c._count.productId]));
  return rows.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    hook: p.hook,
    status: p.status,
    supplier: p.supplier,
    supplierSku: p.supplierSku,
    category: { name: p.category.name, slug: p.category.slug },
    priceMinor: p.priceMinor,
    mrpMinor: p.mrpMinor,
    stock: p.stock,
    trendScore: p.trendScore,
    editorialBoost: p.editorialBoost,
    imageRights: p.imageRights,
    imageCount: p.images.length,
    outboundHost: p.outbound ? (() => { try { return new URL(p.outbound!.url).hostname; } catch { return "(invalid)"; } })() : null,
    clicksTotal: totalMap.get(p.id) ?? 0,
    clicks7: weekMap.get(p.id) ?? 0,
    gate: evaluateGates({
      title: p.title,
      hook: p.hook,
      descriptionMd: p.descriptionMd,
      benefits: JSON.parse(p.benefits || "[]") as string[],
      sourceText: p.sourceText,
      seoTitle: p.seoTitle,
      seoDescription: p.seoDescription,
      images: p.images,
      imageRights: p.imageRights,
      priceMinor: p.priceMinor,
      priceFetchedAt: p.priceFetchedAt,
      outboundUrl: p.outbound?.url ?? null,
      allowedHosts: hosts,
    }),
    draftsUsedAI: p.draftsUsedAI,
    updatedAt: p.updatedAt,
  }));
}

export async function getDashboardStats() {
  const day = 86_400_000;
  const since24 = new Date(Date.now() - day);
  const since7 = new Date(Date.now() - 7 * day);
  const [clicks24, clicks7, topProducts, statuses, agents, messages, published] = await Promise.all([
    dbAdmin.clickEvent.count({ where: { ts: { gte: since24 }, isBot: false } }),
    dbAdmin.clickEvent.count({ where: { ts: { gte: since7 }, isBot: false } }),
    dbAdmin.clickEvent.groupBy({
      by: ["productId"],
      where: { ts: { gte: since7 }, isBot: false },
      _count: { productId: true },
      orderBy: { _count: { productId: "desc" } },
      take: 10,
    }),
    dbAdmin.product.groupBy({ by: ["status"], _count: { status: true } }),
    dbAdmin.agentRun.findMany({ orderBy: { startedAt: "desc" }, take: 8 }),
    dbAdmin.contactMessage.count(),
    dbAdmin.product.findMany({
      where: { status: "PUBLISHED", isDemo: false },
      orderBy: { trendScore: "desc" },
      take: 10,
      select: { id: true, title: true, slug: true, trendScore: true, trendReason: true },
    }),
  ]);
  const topMap = new Map(topProducts.map((t) => [t.productId, t._count.productId]));
  return {
    clicks24,
    clicks7,
    messages,
    statuses: statuses.map((s) => ({ status: s.status, count: s._count.status })),
    agents,
    top: published.map((p) => ({
      ...p,
      clicks7: topMap.get(p.id) ?? 0,
      trendReason: p.trendReason ? (JSON.parse(p.trendReason) as Record<string, unknown>) : null,
    })),
  };
}

export async function getAuditLog(take = 60) {
  return dbAdmin.auditLog.findMany({ orderBy: { ts: "desc" }, take });
}

export async function getSocialQueue() {
  return dbAdmin.socialPost.findMany({
    orderBy: [{ status: "asc" }, { scheduledFor: "desc" }],
    take: 30,
    include: { product: { select: { title: true, slug: true } } },
  });
}

export async function getActiveSessions(userId: string) {
  return dbAdmin.adminSession.findMany({
    where: { userId, expiresAt: { gt: new Date() } },
    orderBy: { lastSeenAt: "desc" },
  });
}

/** Analytics screen: real (bot-filtered) affiliate click data. */
export async function getClickAnalytics() {
  const day = 86_400_000;
  const now = Date.now();
  const since24 = new Date(now - day);
  const since7 = new Date(now - 7 * day);
  const since14 = new Date(now - 14 * day);

  const [perProduct, daily, devices, referrers, placements, totals, bots] = await Promise.all([
    dbAdmin.clickEvent.groupBy({
      by: ["productId"],
      where: { isBot: false },
      _count: { productId: true },
      orderBy: { _count: { productId: "desc" } },
      take: 50,
    }),
    dbAdmin.$queryRaw<{ day: string; n: number }[]>`
      SELECT to_char(ts, 'YYYY-MM-DD') AS day, COUNT(*)::int AS n
      FROM "ClickEvent"
      WHERE "isBot" = false AND ts >= ${since14}
      GROUP BY day
      ORDER BY day ASC`,
    dbAdmin.clickEvent.groupBy({
      by: ["device"],
      where: { isBot: false },
      _count: { device: true },
    }),
    dbAdmin.clickEvent.groupBy({
      by: ["referrerHost"],
      where: { isBot: false, referrerHost: { not: null } },
      _count: { referrerHost: true },
      orderBy: { _count: { referrerHost: "desc" } },
      take: 8,
    }),
    dbAdmin.clickEvent.groupBy({
      by: ["placement"],
      where: { isBot: false, placement: { not: null } },
      _count: { placement: true },
      orderBy: { _count: { placement: "desc" } },
    }),
    dbAdmin.clickEvent.aggregate({
      where: { isBot: false },
      _count: { _all: true },
    }),
    dbAdmin.clickEvent.count({ where: { isBot: true } }),
  ]);

  const ids = perProduct.map((p) => p.productId);
  const [products24, products7, productRows] = await Promise.all([
    dbAdmin.clickEvent.groupBy({
      by: ["productId"],
      where: { isBot: false, ts: { gte: since24 } },
      _count: { productId: true },
    }),
    dbAdmin.clickEvent.groupBy({
      by: ["productId"],
      where: { isBot: false, ts: { gte: since7 } },
      _count: { productId: true },
    }),
    dbAdmin.product.findMany({
      where: { id: { in: ids } },
      select: { id: true, title: true, slug: true, status: true, outbound: { select: { url: true } } },
    }),
  ]);
  const map24 = new Map(products24.map((p) => [p.productId, p._count.productId]));
  const map7 = new Map(products7.map((p) => [p.productId, p._count.productId]));
  const byId = new Map(productRows.map((p) => [p.id, p]));

  return {
    totals: {
      all: totals._count._all,
      last24: [...map24.values()].reduce((a, b) => a + b, 0),
      last7: [...map7.values()].reduce((a, b) => a + b, 0),
      botBlocked: bots,
    },
    rows: perProduct.map((p) => {
      const prod = byId.get(p.productId);
      let host: string | null = null;
      try {
        host = prod?.outbound?.url ? new URL(prod.outbound.url).hostname : null;
      } catch {
        host = null;
      }
      return {
        id: p.productId,
        title: prod?.title ?? "(deleted product)",
        slug: prod?.slug ?? "",
        status: prod?.status ?? "-",
        host,
        total: p._count.productId,
        last7: map7.get(p.productId) ?? 0,
        last24: map24.get(p.productId) ?? 0,
      };
    }),
    daily: daily.map((d) => ({ day: String(d.day), n: Number(d.n) })),
    devices: devices.map((d) => ({ device: d.device ?? "unknown", n: d._count.device })),
    referrers: referrers.map((r) => ({ host: r.referrerHost ?? "?", n: r._count.referrerHost })),
    placements: placements.map((p) => ({ placement: p.placement ?? "?", n: p._count.placement })),
  };
}
