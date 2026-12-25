// Import service - blueprint ch. 7.3 (idempotent, never clobbers human edits).
import { createHash } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma/client";
import type { SupplierAdapter } from "@/lib/supplier/types";

export const slugify = (s: string): string =>
  s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

function hostAllowed(url: string, allowed: string[]): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && allowed.includes(u.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export async function importProducts(db: PrismaClient, adapter: SupplierAdapter, allowedHosts: string[]) {
  const stats = { created: 0, updated: 0, skipped: 0 };
  for await (const p of adapter.fetchAll()) {
    // outbound allowlist at write time
    if (!hostAllowed(p.partnerUrl, allowedHosts)) {
      stats.skipped++;
      continue;
    }
    const existing = await db.product.findUnique({
      where: { supplier_supplierSku: { supplier: p.supplier, supplierSku: p.sku } },
      select: { id: true },
    });
    if (existing) {
      // Update only volatile commercial fields. Titles, copy, SEO and images
      // are owned by the editor.
      await db.product.update({
        where: { id: existing.id },
        data: {
          priceMinor: p.priceMinor,
          mrpMinor: p.mrpMinor,
          priceFetchedAt: new Date(),
          stock: p.inStock === null ? "UNKNOWN" : p.inStock ? "IN_STOCK" : "OUT_OF_STOCK",
          outbound: { upsert: { create: { url: p.partnerUrl }, update: { url: p.partnerUrl } } },
        },
      });
      stats.updated++;
      continue;
    }
    const catSlug = slugify(p.category) || "general";
    const category =
      (await db.category.findUnique({ where: { slug: catSlug } })) ??
      (await db.category.create({
        data: {
          slug: catSlug,
          name: p.category,
          introMd: "",
          seoTitle: p.category,
          seoDescription: p.category,
        },
      }));

    const suffix = createHash("sha256").update(p.sku).digest("hex").slice(0, 5);
    await db.product.create({
      data: {
        supplier: p.supplier,
        supplierSku: p.sku,
        slug: `${slugify(p.title)}-${suffix}`,
        title: p.title,
        hook: "",
        descriptionMd: "",
        benefits: "[]",
        sourceText: p.description,
        categoryId: category.id,
        priceMinor: p.priceMinor,
        mrpMinor: p.mrpMinor,
        priceFetchedAt: new Date(),
        stock: p.inStock === null ? "UNKNOWN" : p.inStock ? "IN_STOCK" : "OUT_OF_STOCK",
        status: "DRAFT", // content agent + quality gates decide what happens next
        outbound: { create: { url: p.partnerUrl } },
      },
    });
    stats.created++;
  }
  return stats;
}
