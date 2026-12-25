// Price sync agent — keeps supplier prices, MRP and stock fresh.
//
// PIPELINE
//   1. scripts/refresh-deodap-prices.mjs (headless browser, runs on a
//      schedule) writes data/deodap-prices.json: the Shopify product JSON
//      for every live deodap listing (price is already in paise).
//   2. THIS module applies that snapshot to the DB (idempotent: only
//      volatile commercial fields — priceMinor, mrpMinor, stock,
//      priceFetchedAt — never titles, copy or SEO).
//   3. If the snapshot is stale (> 26h) it falls back to a direct HTTPS
//      fetch of the supplier's product JSON (works from clean production
//      IPs; politely rate-limited, host-allowlisted, hard timeout).
//
// The web app picks the new prices up through the 60s DTO memo, and the
// 72h freshness rule keeps hiding any price we could not re-verify.
import { readFile } from "node:fs/promises";
import type { PrismaClient } from "@/generated/prisma/client";

const PRICE_FILE = "data/deodap-prices.json";
const STALE_MS = 26 * 3_600_000;
const DIRECT_FETCH_CAP = 20; // per run — never hammer the supplier
const DIRECT_FETCH_DELAY_MS = 900;

export type PriceItem = {
  handle: string;
  priceMinor: number;
  mrpMinor: number | null;
  available: boolean | null;
  at?: string; // per-item scrape time (merged snapshots keep older entries)
};
export type PriceFile = { fetchedAt: string; source: string; items: PriceItem[] };

const isSanePrice = (minor: number) => minor >= 5_000 && minor <= 100_000_00; // ₹50 – ₹1,00,000

function looksLikePriceFile(v: unknown): v is PriceFile {
  if (!v || typeof v !== "object") return false;
  const f = v as Record<string, unknown>;
  if (typeof f.fetchedAt !== "string" || !Array.isArray(f.items)) return false;
  return f.items.every((it) => {
    if (!it || typeof it !== "object") return false;
    const x = it as Record<string, unknown>;
    return (
      typeof x.handle === "string" &&
      x.handle.length > 0 &&
      x.handle.length < 200 &&
      typeof x.priceMinor === "number" &&
      isSanePrice(x.priceMinor) &&
      (x.mrpMinor === null || typeof x.mrpMinor === "number") &&
      (x.available === null || typeof x.available === "boolean")
    );
  });
}

export async function readPriceFile(): Promise<PriceFile | null> {
  try {
    const v = JSON.parse(await readFile(PRICE_FILE, "utf-8")) as unknown;
    return looksLikePriceFile(v) ? v : null;
  } catch {
    return null;
  }
}

/** Direct supplier fetch (production path). Shopify product JSON, paise. */
async function fetchDirect(url: string, allowedHosts: string[]): Promise<PriceItem | null> {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" || !allowedHosts.includes(u.hostname.toLowerCase())) return null;
    const handle = u.pathname.split("/").filter(Boolean).pop() ?? "";
    if (!handle) return null;
    const res = await fetch(`${u.origin}/products/${encodeURIComponent(handle)}.js`, {
      redirect: "follow",
      signal: AbortSignal.timeout(10_000),
      headers: { accept: "application/json", "user-agent": "trendn-price-bot/1.0" },
    });
    if (!res.ok) return null;
    const j = (await res.json()) as { price?: number; compare_at_price?: number | null; available?: boolean };
    if (typeof j.price !== "number" || !isSanePrice(j.price)) return null;
    const mrp = typeof j.compare_at_price === "number" && j.compare_at_price >= j.price ? j.compare_at_price : null;
    return { handle, priceMinor: j.price, mrpMinor: mrp, available: typeof j.available === "boolean" ? j.available : null };
  } catch {
    return null;
  }
}

/** Apply a snapshot to every matching live product. Idempotent, audited by stats. */
export async function applyPrices(db: PrismaClient, file: PriceFile) {
  const stats = { applied: 0, changed: 0, unchanged: 0, matched: 0, missing: 0 };
  const products = await db.product.findMany({
    where: { status: "PUBLISHED" },
    select: { id: true, priceMinor: true, mrpMinor: true, outbound: { select: { url: true } } },
  });
  const bySuffix = new Map<string, { id: string; priceMinor: number | null }[]>();
  for (const p of products) {
    const handle = p.outbound?.url.split("/").filter(Boolean).pop();
    if (!handle) continue;
    const list = bySuffix.get(handle) ?? [];
    list.push({ id: p.id, priceMinor: p.priceMinor });
    bySuffix.set(handle, list);
  }
  const fetchedAt = new Date(file.fetchedAt);
  for (const it of file.items) {
    const targets = bySuffix.get(it.handle);
    if (!targets?.length) {
      stats.missing++;
      continue;
    }
    const itemTime = it.at ? new Date(it.at) : fetchedAt;
    stats.matched++;
    for (const t of targets) {
      stats.applied++;
      if (t.priceMinor === it.priceMinor) stats.unchanged++;
      else stats.changed++;
      await db.product.update({
        where: { id: t.id },
        data: {
          priceMinor: it.priceMinor,
          mrpMinor: it.mrpMinor ?? undefined,
          stock: it.available === null ? "UNKNOWN" : it.available ? "IN_STOCK" : "OUT_OF_STOCK",
          priceFetchedAt: itemTime,
        },
      });
    }
  }
  return stats;
}

/** One full sync: fresh snapshot > direct fetch fallback. */
export async function syncPrices(db: PrismaClient, allowedHosts: string[]) {
  const file = await readPriceFile();
  if (file && Date.now() - new Date(file.fetchedAt).getTime() < STALE_MS) {
    const stats = await applyPrices(db, file);
    return { mode: "snapshot", snapshotAgeHours: +( (Date.now() - new Date(file.fetchedAt).getTime()) / 3_600_000 ).toFixed(1), ...stats };
  }
  // stale or missing snapshot: try the direct route for a bounded set
  const stale = await db.product.findMany({
    where: { status: "PUBLISHED", priceFetchedAt: { lt: new Date(Date.now() - STALE_MS) } },
    select: { id: true, priceMinor: true, outbound: { select: { url: true } } },
    take: DIRECT_FETCH_CAP,
  });
  const stats = { mode: "direct", fetched: 0, changed: 0, failed: 0 };
  for (const p of stale) {
    if (!p.outbound?.url) continue;
    const item = await fetchDirect(p.outbound.url, allowedHosts);
    if (!item) {
      stats.failed++;
    } else {
      stats.fetched++;
      if (p.priceMinor !== item.priceMinor) stats.changed++;
      await db.product.update({
        where: { id: p.id },
        data: {
          priceMinor: item.priceMinor,
          mrpMinor: item.mrpMinor ?? undefined,
          stock: item.available === null ? "UNKNOWN" : item.available ? "IN_STOCK" : "OUT_OF_STOCK",
          priceFetchedAt: new Date(),
        },
      });
    }
    await new Promise((r) => setTimeout(r, DIRECT_FETCH_DELAY_MS));
  }
  return stats;
}
