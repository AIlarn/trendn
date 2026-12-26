// Product editor — one screen, full control: copy, price, category, status,
// affiliate link and the image set (upload / remove / reorder). The public
// catalogue picks changes up immediately (memo + path revalidation).
import Link from "next/link";
import { notFound } from "next/navigation";
import Image from "next/image";
import { requireAdmin } from "@/lib/security/dal";
import { dbAdmin } from "@/lib/db/admin";

import { webEnv } from "@/lib/env";
import { getSiteIntegrations } from "@/lib/settings";
import { evaluateGates } from "@/lib/gates/gates";
import { ActionForm } from "./action-form";
import {
  updateProductAction,
  setOutboundAction,
  uploadImageAction,
  deleteImageAction,
  makePrimaryImageAction,
} from "./edit";

export default async function ProductEditorPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;

  const p = await dbAdmin.product.findUnique({
    where: { id },
    include: { images: { orderBy: { sortOrder: "asc" } }, outbound: true, category: true },
  });
  if (!p) notFound();

  const [cats, clickAgg] = await Promise.all([
    dbAdmin.category.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true, slug: true } }),
    dbAdmin.clickEvent.aggregate({
      where: { productId: id, isBot: false },
      _count: { _all: true },
    }),
  ]);
  const { extraHosts } = await getSiteIntegrations();

  const benefits = (JSON.parse(p.benefits || "[]") as string[]).join("\n");
  const rupees = (minor: number | null) => (minor === null ? "" : (minor / 100).toFixed(0));
  const envHosts = webEnv().ALLOWED_OUTBOUND_HOSTS;

  // Live publish-readiness: the same gates the publish action enforces,
  // written out as a checklist so "N issues" is never a mystery number.
  const gate = evaluateGates({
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
    allowedHosts: [...envHosts, ...extraHosts],
  });

  const label = "block text-xs font-bold uppercase tracking-wide text-ink/60";
  const field =
    "mt-1 w-full rounded-xl border border-brand-100 bg-white px-3 py-2.5 text-sm text-ink shadow-inner outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-200";

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/admin/products" className="text-sm font-bold text-brand-700 hover:underline">
            ← All products
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-brand-900">{p.title}</h1>
          <p className="mt-1 text-sm text-ink/60">
            {p.category.name} · {p.supplier}:{p.supplierSku} ·{" "}
            <Link href={`/product/${p.slug}`} target="_blank" className="font-semibold text-brand-700 hover:underline">
              view on site ↗
            </Link>
            {" · "}
            <Link href={`/admin/analytics#p-${p.id}`} className="font-semibold text-brand-700 hover:underline">
              {clickAgg._count._all} real clicks
            </Link>
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${p.status === "PUBLISHED" ? "bg-green-100 text-green-800" : "bg-ink/10 text-ink"}`}>
          {p.status}
        </span>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        {/* ------- copy / price / status ------- */}
        <section className="rounded-[var(--radius-card)] border border-brand-50 bg-white p-6 shadow-card">
          <h2 className="text-lg font-bold text-brand-900">Product details</h2>
          <ActionForm action={updateProductAction.bind(null, p.id)} submitLabel="Save product" submitClass="min-h-11 rounded-xl bg-brand-700 px-6 text-sm font-bold text-white">
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className={label} htmlFor="title">Title</label>
                <input id="title" name="title" defaultValue={p.title} required minLength={8} maxLength={160} className={field} />
              </div>
              <div className="sm:col-span-2">
                <label className={label} htmlFor="hook">Hook (one-line summary)</label>
                <input id="hook" name="hook" defaultValue={p.hook} required minLength={8} maxLength={300} className={field} />
              </div>
              <div className="sm:col-span-2">
                <label className={label} htmlFor="descriptionMd">Description (Markdown)</label>
                <textarea id="descriptionMd" name="descriptionMd" defaultValue={p.descriptionMd} required rows={10} className={`${field} font-mono text-xs leading-relaxed`} />
              </div>
              <div className="sm:col-span-2">
                <label className={label} htmlFor="benefits">Benefits — one per line (max 12)</label>
                <textarea id="benefits" name="benefits" defaultValue={benefits} rows={5} className={field} />
              </div>
              <div>
                <label className={label} htmlFor="price">Price (Rs., blank = hide price)</label>
                <input id="price" name="price" defaultValue={rupees(p.priceMinor)} inputMode="numeric" placeholder="e.g. 499" className={field} />
                <p className="mt-1 text-xs text-ink/45">Saving a new price refreshes its “fresh for 72h” clock.</p>
              </div>
              <div>
                <label className={label} htmlFor="mrp">MRP (Rs., optional)</label>
                <input id="mrp" name="mrp" defaultValue={rupees(p.mrpMinor)} inputMode="numeric" placeholder="e.g. 999" className={field} />
              </div>
              <div>
                <label className={label} htmlFor="categoryId">Category</label>
                <select id="categoryId" name="categoryId" defaultValue={p.categoryId} className={field}>
                  {cats.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={label} htmlFor="status">Status</label>
                <select id="status" name="status" defaultValue={p.status} className={field}>
                  {["DRAFT", "REVIEW", "PUBLISHED", "ARCHIVED"].map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={label} htmlFor="seoTitle">SEO title (optional)</label>
                <input id="seoTitle" name="seoTitle" defaultValue={p.seoTitle ?? ""} maxLength={200} className={field} />
              </div>
              <div>
                <label className={label} htmlFor="seoDescription">SEO description (optional)</label>
                <input id="seoDescription" name="seoDescription" defaultValue={p.seoDescription ?? ""} maxLength={400} className={field} />
              </div>
            </div>
          </ActionForm>
        </section>

        <div className="space-y-8">
          {/* ------- publish readiness (gate checklist) ------- */}
          <section
            aria-label="Publish readiness"
            className={`rounded-[var(--radius-card)] border p-6 shadow-card ${gate.ok ? "border-green-200 bg-green-50/50" : "border-tang-100 bg-tang-50/60"}`}
          >
            <h2 className="text-lg font-bold text-brand-900">
              {gate.ok ? "✓ Ready to publish" : `Publish readiness — ${gate.reasons.length} to fix`}
            </h2>
            <ul className="mt-3 space-y-1.5 text-sm">
              {gate.ok ? (
                <li className="font-semibold text-green-800">
                  All quality gates pass — the publish button in Review will accept this product.
                </li>
              ) : (
                gate.reasons.map((r) => (
                  <li key={r} className="flex gap-2 text-ink/85">
                    <span aria-hidden className="font-bold text-tang-600">✗</span>
                    <span>{r}</span>
                  </li>
                ))
              )}
            </ul>
          </section>

          {/* ------- affiliate link ------- */}
          <section className="rounded-[var(--radius-card)] border border-brand-50 bg-white p-6 shadow-card">
            <h2 className="text-lg font-bold text-brand-900">Affiliate link</h2>
            <p className="mt-1 text-sm text-ink/60">
              Where <span className="font-mono text-xs">/go/{p.slug}</span> sends visitors. Paste your affiliate
              URL (with tracking params) — clicks are counted for real on every redirect.
            </p>
            <ActionForm action={setOutboundAction.bind(null, p.id)} submitLabel="Save affiliate link" submitClass="min-h-11 rounded-xl bg-tang-500 px-6 text-sm font-bold text-ink">
              <label className={`${label} mt-4`} htmlFor="url">Destination URL (https only)</label>
              <input
                id="url"
                name="url"
                defaultValue={p.outbound?.url ?? ""}
                placeholder="https://www.amazon.in/dp/XXXX?tag=yourtag-21"
                className={`${field} font-mono text-xs`}
              />
            </ActionForm>
            <div className="mt-4 rounded-xl bg-brand-50/70 p-3 text-xs leading-relaxed text-brand-900">
              <p className="font-bold">Allowed hosts right now:</p>
              <p className="mt-1 font-mono">
                {[...envHosts, ...extraHosts].join(" · ") || "none"}
              </p>
              <p className="mt-2 text-ink/60">
                Affiliate hosts (amazon.in, flipkart.net, …) are added in
                <Link href="/admin/settings#affiliate" className="mx-1 font-bold text-brand-700 hover:underline">
                  Settings → Affiliate hosts
                </Link>
                then they work everywhere at once.
              </p>
            </div>
          </section>

          {/* ------- images ------- */}
          <section className="rounded-[var(--radius-card)] border border-brand-50 bg-white p-6 shadow-card">
            <h2 className="text-lg font-bold text-brand-900">Images</h2>
            <p className="mt-1 text-sm text-ink/60">
              Upload converts to 1000×1250 WebP. “Make first” chooses the card / hero shot.
            </p>

            <ActionForm action={uploadImageAction.bind(null, p.id)} submitLabel="Upload image" submitClass="min-h-11 rounded-xl bg-brand-700 px-6 text-sm font-bold text-white">
              <label className={`${label} mt-4`} htmlFor="file">Image file (PNG / JPG / WebP, max 8 MB)</label>
              <input id="file" name="file" type="file" accept="image/png,image/jpeg,image/webp,image/avif" required className={`${field} file:mr-3 file:rounded-lg file:border-0 file:bg-brand-100 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-brand-900`} />
              <label className={`${label} mt-3`} htmlFor="alt">Alt text</label>
              <input id="alt" name="alt" defaultValue={p.title} maxLength={200} className={field} />
            </ActionForm>

            <ul className="mt-5 space-y-3">
              {p.images.map((img, i) => (
                <li key={img.id} className="flex items-center gap-3 rounded-xl border border-brand-50 p-2">
                  <Image src={img.url} alt={img.alt} width={48} height={60} className="h-16 w-12 rounded-lg object-cover" unoptimized />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-ink/80">
                      {i === 0 ? "① " : ""}{img.alt}
                    </p>
                    <p className="truncate font-mono text-[10px] text-ink/45">{img.url}</p>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    {i > 0 && (
                      <ActionForm action={makePrimaryImageAction.bind(null, p.id)} submitLabel="Make first" compact submitClass="min-h-9 rounded-lg bg-brand-50 px-2.5 text-[11px] font-bold text-brand-800">
                        <input type="hidden" name="imageId" value={img.id} />
                      </ActionForm>
                    )}
                    <ActionForm action={deleteImageAction.bind(null, p.id)} submitLabel="Remove" compact submitClass="min-h-9 rounded-lg bg-red-50 px-2.5 text-[11px] font-bold text-red-700">
                      <input type="hidden" name="imageId" value={img.id} />
                    </ActionForm>
                  </div>
                </li>
              ))}
              {p.images.length === 0 && (
                <li className="rounded-xl bg-ink/5 p-4 text-sm font-semibold text-ink/60">
                  No images — a product needs at least one to publish.
                </li>
              )}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
