"use server";

// Product editor server actions — full control over one product:
// copy (title/hook/description/benefits/SEO), price, category, status,
// the affiliate (outbound) link, and the image set (upload / URL / order).
// Same discipline as every admin action: auth first, Zod validation,
// audit log, memo + path revalidation. Actions return { ok, error } state
// (useActionState contract) so the editor can show validation messages
// instead of a raw server error.
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { dbAdmin } from "@/lib/db/admin";
import { webEnv } from "@/lib/env";
import { requireAdmin } from "@/lib/security/dal";
import { audit } from "@/lib/security/audit";
import { invalidateMemo } from "@/lib/data/memo";
import { allOutboundHosts } from "@/lib/outbound";

const Id = z.string().min(10).max(40);
export type EditState = { ok?: boolean; error?: string; message?: string };

function zodMessage(e: unknown): string {
  if (e instanceof z.ZodError) {
    const first = e.issues[0];
    if (!first) return "Invalid input";
    return `${first.path.join(".") || "input"}: ${first.message}`;
  }
  if (e instanceof Error) return e.message;
  return "Unexpected error";
}

function revalidateProduct(slug: string): void {
  invalidateMemo();
  revalidatePath(`/product/${slug}`);
  revalidatePath("/");
  revalidatePath("/trending");
  revalidatePath("/new");
  revalidatePath("/admin/products");
}

/** Fields the editor may change. Price is entered in rupees, stored paise. */
export async function updateProductAction(
  rawId: string,
  _prev: EditState,
  formData: FormData,
): Promise<EditState> {
  try {
    const s = await requireAdmin();
    const id = Id.parse(rawId);
    const schema = z.object({
      title: z.string().trim().min(8).max(160),
      hook: z.string().trim().min(8).max(300),
      descriptionMd: z.string().trim().min(40).max(20_000),
      benefits: z.string().trim().max(2000).optional(),
      price: z.string().trim().max(16).optional(), // rupees, "" = hide price
      mrp: z.string().trim().max(16).optional(),
      seoTitle: z.string().trim().max(200).optional(),
      seoDescription: z.string().trim().max(400).optional(),
      categoryId: z.coerce.number().int().positive(),
      status: z.enum(["DRAFT", "REVIEW", "PUBLISHED", "ARCHIVED"]),
    });
    const f = schema.parse(Object.fromEntries(formData));

    const rs = (v?: string) => {
      const t = (v ?? "").replace(/[₹,\s]/g, "");
      if (!t) return null;
      const n = z.coerce.number().min(0).max(100_000_000).parse(t);
      return Math.round(n * 100);
    };

    const benefits = (f.benefits ?? "")
      .split("\n")
      .map((b) => b.trim())
      .filter(Boolean)
      .slice(0, 12);

    const before = await dbAdmin.product.findUnique({
      where: { id },
      select: { slug: true, title: true, priceMinor: true, priceFetchedAt: true },
    });
    if (!before) throw new Error("product not found");

    // A human-set price is fresh by definition (resets the 72h staleness clock).
    const priceChanged = rs(f.price) !== before.priceMinor;

    await dbAdmin.product.update({
      where: { id },
      data: {
        title: f.title,
        hook: f.hook,
        descriptionMd: f.descriptionMd,
        benefits: JSON.stringify(benefits),
        priceMinor: rs(f.price),
        mrpMinor: rs(f.mrp),
        priceFetchedAt:
          rs(f.price) === null ? null : priceChanged ? new Date() : before.priceFetchedAt,
        seoTitle: f.seoTitle || null,
        seoDescription: f.seoDescription || null,
        categoryId: f.categoryId,
        status: f.status,
      },
    });
    await audit({
      actor: s.user.id,
      action: "product.edit",
      entity: "product",
      entityId: id,
      diff: { title: [before.title, f.title], price: [before.priceMinor, rs(f.price)], status: f.status },
    });
    revalidateProduct(before.slug);
    return { ok: true, message: "Product saved." };
  } catch (e) {
    return { error: zodMessage(e) };
  }
}

/** Set the affiliate / outbound link. Empty string clears it. */
export async function setOutboundAction(
  rawId: string,
  _prev: EditState,
  formData: FormData,
): Promise<EditState> {
  try {
    const s = await requireAdmin();
    const id = Id.parse(rawId);
    const raw = z.string().trim().max(2000).parse(formData.get("url") ?? "");
    const product = await dbAdmin.product.findUnique({ where: { id }, select: { slug: true } });
    if (!product) throw new Error("product not found");

    if (raw === "") {
      await dbAdmin.outboundLink.deleteMany({ where: { productId: id } });
      await audit({ actor: s.user.id, action: "outbound.clear", entity: "product", entityId: id });
      revalidateProduct(product.slug);
      return { ok: true, message: "Affiliate link removed." };
    }

    const url = z.url().parse(raw);
    const parsed = new URL(url);
    const hosts = await allOutboundHosts(webEnv());
    const host = parsed.hostname.toLowerCase();
    const ok =
      parsed.protocol === "https:" &&
      hosts.some((h) => host === h || (h.startsWith("*.") && host.endsWith(h.slice(1))));
    if (!ok) {
      return {
        error: `Host "${host}" is not on the allowlist. Add it in Settings → Affiliate hosts (URL must be https).`,
      };
    }
    await dbAdmin.outboundLink.upsert({
      where: { productId: id },
      create: { productId: id, url },
      update: { url },
    });
    await audit({ actor: s.user.id, action: "outbound.set", entity: "product", entityId: id, diff: { host } });
    revalidateProduct(product.slug);
    return { ok: true, message: `Affiliate link saved → ${host}` };
  } catch (e) {
    return { error: zodMessage(e) };
  }
}

// Upload an image file: sharp converts to 1000x1250 WebP. The bytes are
// stored in the media_blobs table — Vercel's lambda filesystem is READ-ONLY
// (writing to public/ fails with EROFS in production), so Postgres is the
// single writable media store; the /media route serves them.
export async function uploadImageAction(
  rawId: string,
  _prev: EditState,
  formData: FormData,
): Promise<EditState> {
  try {
    const s = await requireAdmin();
    const id = Id.parse(rawId);
    const file = formData.get("file");
    const alt = z.string().trim().max(200).parse(formData.get("alt") ?? "");
    if (!(file instanceof File) || file.size === 0) return { error: "Choose a file first." };
    if (file.size > 8 * 1024 * 1024) return { error: "File too large (max 8 MB)." };
    if (!/^image\/(png|jpeg|webp|avif)$/.test(file.type))
      return { error: "Only PNG, JPG, WebP or AVIF images." };

    const product = await dbAdmin.product.findUnique({ where: { id }, select: { slug: true } });
    if (!product) throw new Error("product not found");

    const buf = Buffer.from(await file.arrayBuffer());
    const name = `${randomUUID().slice(0, 8)}.webp`;
    const converted = await sharp(buf)
      .resize(1000, 1250, { fit: "cover", position: "centre" })
      .webp({ quality: 82 })
      .toBuffer();
    const url = `/media/products/${product.slug}/${name}`;
    await dbAdmin.mediaBlob.create({
      data: { path: url, contentType: "image/webp", bytes: converted, size: converted.length },
    });

    const count = await dbAdmin.productImage.count({ where: { productId: id } });
    await dbAdmin.productImage.create({
      data: { productId: id, url, alt: alt || product.slug, width: 1000, height: 1250, sortOrder: count },
    });
    await audit({ actor: s.user.id, action: "image.upload", entity: "product", entityId: id, diff: { url } });
    revalidateProduct(product.slug);
    return { ok: true, message: "Image uploaded." };
  } catch (e) {
    return { error: zodMessage(e) };
  }
}

export async function deleteImageAction(
  rawId: string,
  _prev: EditState,
  formData: FormData,
): Promise<EditState> {
  try {
    const s = await requireAdmin();
    const id = Id.parse(rawId);
    const imageId = Id.parse(formData.get("imageId"));
    const product = await dbAdmin.product.findUnique({ where: { id }, select: { slug: true } });
    if (!product) throw new Error("product not found");
    const image = await dbAdmin.productImage.findUnique({
      where: { id: imageId },
      select: { url: true },
    });
    await dbAdmin.productImage.deleteMany({ where: { id: imageId, productId: id } });
    // Drop the runtime-uploaded bytes too (repo-shipped files simply stay).
    if (image) await dbAdmin.mediaBlob.deleteMany({ where: { path: image.url } });
    await audit({ actor: s.user.id, action: "image.delete", entity: "product", entityId: id, diff: { imageId } });
    revalidateProduct(product.slug);
    return { ok: true, message: "Image removed." };
  } catch (e) {
    return { error: zodMessage(e) };
  }
}

/** Move an image to the front (it becomes the card / hero shot). */
export async function makePrimaryImageAction(
  rawId: string,
  _prev: EditState,
  formData: FormData,
): Promise<EditState> {
  try {
    const s = await requireAdmin();
    const id = Id.parse(rawId);
    const imageId = Id.parse(formData.get("imageId"));
    const product = await dbAdmin.product.findUnique({ where: { id }, select: { slug: true } });
    if (!product) throw new Error("product not found");
    const images = await dbAdmin.productImage.findMany({
      where: { productId: id },
      orderBy: { sortOrder: "asc" },
    });
    const rest = images.filter((i) => i.id !== imageId);
    const target = images.find((i) => i.id === imageId);
    if (!target) return { error: "Image not found." };
    await dbAdmin.$transaction([
      ...[target, ...rest].map((img, idx) =>
        dbAdmin.productImage.update({ where: { id: img.id }, data: { sortOrder: idx } }),
      ),
    ]);
    await audit({ actor: s.user.id, action: "image.primary", entity: "product", entityId: id, diff: { imageId } });
    revalidateProduct(product.slug);
    return { ok: true, message: "Moved to first position." };
  } catch (e) {
    return { error: zodMessage(e) };
  }
}
