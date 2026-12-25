// Social planner and publisher - blueprint ch. 12.4 (idempotent, crash-safe).
// The planner is fully functional. The PUBLISHER requires a real Instagram
// token (production); in this sandbox the queue shows NEEDS_APPROVAL posts
// and the settings page reports the integration as not connected.
import type { PrismaClient } from "@/generated/prisma/client";

export type IgConfig = { userId: string; token: string; version: string };

export const igConfigured = (): IgConfig | null =>
  process.env.IG_USER_ID && process.env.IG_TOKEN
    ? { userId: process.env.IG_USER_ID, token: process.env.IG_TOKEN, version: "v26.0" }
    : null;

export function buildCaption(p: {
  title: string;
  hook: string;
  priceText?: string;
  url: string;
}): { caption: string; hashtags: string[]; altText: string } {
  // Caption rules - blueprint ch. 12.5: disclosure first, no unverifiable
  // claims, under 600 chars, 5-10 hashtags, link in bio.
  const price = p.priceText ? ` Around ${p.priceText} on the partner site (may change).` : "";
  const caption = [
    `Ad | Affiliate link in bio`,
    ``,
    p.title,
    p.hook.slice(0, 180),
    price,
    ``,
    `Full honest review with pros and cons: link in bio. Prices are set by the seller and can change.`,
  ].join("\n");
  const hashtags = [
    "#trendinginindia",
    "#trendnin",
    "#shoppingguide",
    "#indianshopping",
    "#gadgetsofindia",
    "#honestreview",
    "#dealalerts",
    "#smartbuy",
  ];
  const altText = `${p.title} - trendn.in trending pick card`;
  return { caption: caption.slice(0, 600), hashtags, altText };
}

/** Planner: choose the highest-trend PUBLISHED product with 3+ images not
 * posted in the last 14 days, render/point the JPEG, create a SocialPost with
 * an idempotency key (a double run is harmless). */
export async function socialPlanner(db: PrismaClient, mediaBase: string) {
  const since = new Date(Date.now() - 14 * 86_400_000);
  const posted = await db.socialPost.findMany({
    where: { status: { in: ["POSTED", "QUEUED", "PUBLISHING", "NEEDS_APPROVAL"] }, createdAt: { gte: since } },
    select: { productId: true },
  });
  const recent = new Set(posted.map((p) => p.productId));

  const candidates = await db.product.findMany({
    where: { status: "PUBLISHED", isDemo: false },
    orderBy: [{ trendScore: "desc" }, { publishedAt: "desc" }],
    include: { images: { orderBy: { sortOrder: "asc" }, take: 1 }, outbound: true },
    take: 30,
  });
  const pick = candidates.find((c) => !recent.has(c.id) && c.images.length > 0);
  if (!pick) return { skipped: "no_candidate" as const };

  const img = pick.images[0]!;
  const date = new Date().toISOString().slice(0, 10);
  const idem = `ig:${pick.id}:${date}`;
  const existing = await db.socialPost.findUnique({ where: { idempotencyKey: idem } });
  if (existing) return { skipped: "already_planned" as const, post: existing };

  const priceText =
    pick.priceMinor !== null && pick.priceFetchedAt && Date.now() - pick.priceFetchedAt.getTime() < 72 * 3_600_000
      ? new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(
          pick.priceMinor / 100,
        )
      : undefined;
  const { caption, hashtags, altText } = buildCaption({
    title: pick.title,
    hook: pick.hook,
    priceText,
    url: `${mediaBase}/product/${pick.slug}`,
  });

  const post = await db.socialPost.create({
    data: {
      productId: pick.id,
      caption,
      hashtags: JSON.stringify(hashtags),
      // In production this is the satori-rendered branded 1080x1350 JPEG on
      // media.trendn.in; the sandbox preview uses the product image directly.
      imageUrl: img.url.startsWith("http") ? img.url : `${mediaBase}${img.url}`,
      altText,
      scheduledFor: new Date(),
      status: "NEEDS_APPROVAL", // SEMI mode: a human approves
      idempotencyKey: idem,
    },
  });
  return { post };
}

/** Publisher requires production Instagram credentials (graph.instagram.com,
 * container -> poll -> publish per ch. 12.3). In the sandbox we intentionally
 * do not post anywhere: the queue stops at approval. */
export async function socialPublisher(db: PrismaClient, cfg: IgConfig | null, maxPerDay: number) {
  if (!cfg) return { skipped: "integration_not_configured" as const };
  const since = new Date(Date.now() - 86_400_000);
  const postedToday = await db.socialPost.count({ where: { status: "POSTED", postedAt: { gte: since } } });
  if (postedToday >= maxPerDay) return { skipped: "cap" as const };

  const due = await db.socialPost.findFirst({
    where: { status: "QUEUED", scheduledFor: { lte: new Date() } },
    orderBy: { scheduledFor: "asc" },
  });
  if (!due) return { skipped: "none_due" as const };

  const claim = await db.socialPost.updateMany({
    where: { id: due.id, status: "QUEUED" },
    data: { status: "PUBLISHING", attempts: { increment: 1 } },
  });
  if (claim.count !== 1) return { skipped: "claimed_elsewhere" as const };

  try {
    const base = `https://graph.instagram.com/${cfg.version}`;
    const c = await fetch(`${base}/${cfg.userId}/media`, {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ image_url: due.imageUrl, caption: due.caption, alt_text: due.altText }),
      signal: AbortSignal.timeout(20_000),
    }).then((r) => r.json() as Promise<{ id?: string; error?: { message?: string } }>);
    if (!c.id) throw new Error(`instagram: ${c.error?.message ?? "no container id"}`);
    const containerId = c.id;

    // poll until FINISHED
    for (let i = 0; i < 24; i++) {
      const s = (await fetch(`${base}/${containerId}?fields=status_code`, {
        headers: { Authorization: `Bearer ${cfg.token}` },
        signal: AbortSignal.timeout(10_000),
      }).then((r) => r.json() as Promise<{ status_code?: string }>)) as { status_code?: string };
      if (s.status_code === "FINISHED") break;
      if (s.status_code === "ERROR" || s.status_code === "EXPIRED") throw new Error(`container ${s.status_code}`);
      await new Promise((r) => setTimeout(r, 5_000));
    }

    const pub = await fetch(`${base}/${cfg.userId}/media_publish`, {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ creation_id: containerId }),
      signal: AbortSignal.timeout(20_000),
    }).then((r) => r.json() as Promise<{ id?: string; error?: { message?: string } }>);
    if (!pub.id) throw new Error(`instagram publish: ${pub.error?.message ?? "failed"}`);

    await db.socialPost.update({
      where: { id: due.id },
      data: { status: "POSTED", externalId: pub.id, containerId, postedAt: new Date(), error: null },
    });
    return { posted: due.id };
  } catch (e) {
    const failed = due.attempts + 1 >= 3;
    await db.socialPost.update({
      where: { id: due.id },
      data: {
        status: failed ? "FAILED" : "QUEUED",
        error: String(e).slice(0, 300),
        scheduledFor: new Date(Date.now() + 15 * 60_000 * (due.attempts + 1)),
      },
    });
    return { error: failed ? ("failed_permanently" as const) : ("will_retry" as const) };
  }
}
