"use server";

// Create-product server action — the owner adds products by hand (own
// purchases, direct brand deals) instead of only via the supplier import.
// Same discipline as every admin action: auth first, Zod validation, gate
// data captured at birth (image rights, SEO fields, fresh price), audit
// log, memo invalidation. On success we redirect to the full editor so
// the remaining images can be uploaded right away.
import { z } from "zod";
import { redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { dbAdmin } from "@/lib/db/admin";
import { webEnv } from "@/lib/env";
import { requireAdmin } from "@/lib/security/dal";
import { audit } from "@/lib/security/audit";
import { invalidateMemo } from "@/lib/data/memo";
import { allOutboundHosts } from "@/lib/outbound";

export type CreateState = { ok?: boolean; error?: string; message?: string };

function zodMessage(e: unknown): string {
  if (e instanceof z.ZodError) {
    const first = e.issues[0];
    if (!first) return "Invalid input";
    return `${first.path.join(".") || "input"}: ${first.message}`;
  }
  if (e instanceof Error) return e.message;
  return "Unexpected error";
}

/** title → url-safe slug, de-duplicated against the catalogue. */
async function uniqueSlug(title: string): Promise<string> {
  const base =
    title
      .toLowerCase()
      .replace(/['’]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64) || "product";
  let slug = base;
  for (let i = 2; i < 200; i++) {
    const clash = await dbAdmin.product.findUnique({ where: { slug }, select: { id: true } });
    if (!clash) return slug;
    slug = `${base}-${i}`;
  }
  return `${base}-${Date.now()}`;
}

const rs = (v?: string) => {
  const t = (v ?? "").replace(/[₹,\s]/g, "");
  if (!t) return null;
  const n = z.coerce.number().min(0).max(100_000_000).parse(t);
  return Math.round(n * 100);
};

export async function createProductAction(
  _prev: CreateState,
  formData: FormData,
): Promise<CreateState> {
  let createdId: string | undefined;
  try {
    const s = await requireAdmin();
    const schema = z.object({
      title: z.string().trim().min(8).max(160),
      hook: z.string().trim().min(8).max(300),
      descriptionMd: z.string().trim().min(40).max(20_000),
      benefits: z.string().trim().max(2000).optional(),
      price: z.string().trim().max(16).optional(),
      mrp: z.string().trim().max(16).optional(),
      categoryId: z.coerce.number().int().positive(),
      seoTitle: z.string().trim().max(200).optional(),
      seoDescription: z.string().trim().max(400).optional(),
      imageRights: z.enum(["", "OWN", "LICENSED", "SUPPLIER_PERMITTED"]),
      affiliateUrl: z.string().trim().max(2000).optional(),
    });
    const f = schema.parse(Object.fromEntries(formData));

    // affiliate URL (optional but validated against the allowlist up front)
    let outboundUrl: string | null = null;
    if (f.affiliateUrl) {
      const url = z.url().parse(f.affiliateUrl);
      const parsed = new URL(url);
      const host = parsed.hostname.toLowerCase();
      const hosts = await allOutboundHosts(webEnv());
      const ok =
        parsed.protocol === "https:" &&
        hosts.some((h) => host === h || (h.startsWith("*.") && host.endsWith(h.slice(1))));
      if (!ok) {
        return {
          error: `Affiliate host "${host}" is not allowlisted. Add it in Settings → Affiliate hosts first (https URLs only).`,
        };
      }
      outboundUrl = url;
    }

    const benefits = (f.benefits ?? "")
      .split("\n")
      .map((b) => b.trim())
      .filter(Boolean)
      .slice(0, 12);

    const slug = await uniqueSlug(f.title);
    const price = rs(f.price);

    const p = await dbAdmin.product.create({
      data: {
        slug,
        supplier: "manual",
        supplierSku: `m-${Date.now().toString(36)}-${randomUUID().slice(0, 6)}`,
        title: f.title,
        hook: f.hook,
        descriptionMd: f.descriptionMd,
        benefits: JSON.stringify(benefits),
        priceMinor: price,
        mrpMinor: rs(f.mrp),
        priceFetchedAt: price === null ? null : new Date(), // human-set = fresh
        categoryId: f.categoryId,
        seoTitle: f.seoTitle || null,
        seoDescription: f.seoDescription || null,
        imageRights: f.imageRights === "" ? null : f.imageRights,
        status: "DRAFT",
      },
    });
    createdId = p.id;

    if (outboundUrl) {
      await dbAdmin.outboundLink.create({ data: { productId: p.id, url: outboundUrl } });
    }

    // optional first image — sharp converts to 1000×1250 WebP. Bytes go to
    // the media_blobs table (Vercel's lambda fs is read-only; public/ writes
    // would EROFS in production) and are served by the /media route.
    const file = formData.get("file");
    const alt = z.string().trim().max(200).parse(formData.get("alt") ?? "");
    if (file instanceof File && file.size > 0) {
      if (file.size > 8 * 1024 * 1024) return { error: "Image too large (max 8 MB)." };
      if (!/^image\/(png|jpeg|webp|avif)$/.test(file.type)) {
        return { error: "Only PNG, JPG, WebP or AVIF images." };
      }
      const buf = Buffer.from(await file.arrayBuffer());
      const name = `${randomUUID().slice(0, 8)}.webp`;
      const converted = await sharp(buf)
        .resize(1000, 1250, { fit: "cover", position: "centre" })
        .webp({ quality: 82 })
        .toBuffer();
      const url = `/media/products/${slug}/${name}`;
      await dbAdmin.mediaBlob.create({
        data: { path: url, contentType: "image/webp", bytes: converted, size: converted.length },
      });
      await dbAdmin.productImage.create({
        data: {
          productId: p.id,
          url,
          alt: alt || f.title,
          width: 1000,
          height: 1250,
          sortOrder: 0,
        },
      });
    }

    await audit({
      actor: s.user.id,
      action: "product.create",
      entity: "product",
      entityId: p.id,
      diff: { title: f.title, slug, affiliate: Boolean(outboundUrl) },
    });
    invalidateMemo();
  } catch (e) {
    return { error: zodMessage(e) };
  }
  redirect(`/admin/products/${createdId}`);
}
