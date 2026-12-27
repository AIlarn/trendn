// New product — the owner creates catalogue entries by hand: copy, price,
// category, affiliate link and the first image, all in one screen. The
// product is born as a DRAFT with a fresh price clock; after saving you
// land on the full editor to add the remaining images and publish (gates
// apply exactly like imported products — the checklist below mirrors them).
import Link from "next/link";
import { requireAdmin } from "@/lib/security/dal";
import { dbAdmin } from "@/lib/db/admin";
import { getSiteIntegrations } from "@/lib/settings";
import { webEnv } from "@/lib/env";
import { ActionForm } from "../[id]/action-form";
import { createProductAction } from "./edit";

export default async function NewProductPage() {
  await requireAdmin();
  const cats = await dbAdmin.category.findMany({
    orderBy: { sortOrder: "asc" },
    select: { id: true, name: true, slug: true },
  });
  const { extraHosts } = await getSiteIntegrations();
  const envHosts = webEnv().ALLOWED_OUTBOUND_HOSTS;

  const label = "block text-xs font-bold uppercase tracking-wide text-ink/60";
  const field =
    "mt-1 w-full rounded-xl border border-brand-100 bg-white px-3 py-2.5 text-sm text-ink shadow-inner outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-200";

  return (
    <div className="space-y-8">
      <div>
        <Link href="/admin/products" className="text-sm font-bold text-brand-700 hover:underline">
          ← All products
        </Link>
        <h1 className="mt-1 text-2xl font-bold text-brand-900">New product</h1>
        <p className="mt-1 text-sm text-ink/60">
          Add a product by hand — it saves as <span className="font-bold">DRAFT</span>, then opens
          the full editor where you can add more images and publish.
        </p>
      </div>

      {/* What the publish gates will check — written down so nothing is a mystery. */}
      <section className="rounded-[var(--radius-card)] border border-tang-100 bg-tang-50/60 p-5">
        <h2 className="text-sm font-bold uppercase tracking-wide text-tang-700">
          Before it can be published (quality gates)
        </h2>
        <ul className="mt-2 grid gap-1.5 text-sm text-ink/80 sm:grid-cols-2">
          <li>• Description of at least <b>150 words</b></li>
          <li>• At least <b>3 benefits</b> (one per line)</li>
          <li>• At least <b>3 images</b> with alt text (10+ chars) — add the rest in the editor after saving</li>
          <li>• Image rights confirmed (below)</li>
          <li>• SEO title ≤ 60 chars and SEO description 70–155 chars</li>
          <li>• A price (marked fresh today) and a valid https affiliate link</li>
        </ul>
      </section>

      {/* ONE form wraps BOTH columns: the affiliate URL and the first image
          belong to the create action too — outside a form they would render
          but never be submitted (that is exactly the bug this fixes). */}
      <ActionForm
        action={createProductAction}
        submitLabel="Create product"
        submitClass="min-h-11 rounded-xl bg-brand-700 px-6 text-sm font-bold text-white"
      >
        <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
          <section className="rounded-[var(--radius-card)] border border-brand-50 bg-white p-6 shadow-card">
            <h2 className="text-lg font-bold text-brand-900">Product details</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className={label} htmlFor="title">Title</label>
                <input id="title" name="title" required minLength={8} maxLength={160} placeholder="e.g. Stainless Steel Water Dispenser 20L" className={field} />
              </div>
              <div className="sm:col-span-2">
                <label className={label} htmlFor="hook">Hook (one-line summary)</label>
                <input id="hook" name="hook" required minLength={8} maxLength={300} placeholder="One honest sentence about why it is worth a look" className={field} />
              </div>
              <div className="sm:col-span-2">
                <label className={label} htmlFor="descriptionMd">Description (Markdown, 150+ words to publish)</label>
                <textarea id="descriptionMd" name="descriptionMd" required rows={10} className={`${field} font-mono text-xs leading-relaxed`} />
              </div>
              <div className="sm:col-span-2">
                <label className={label} htmlFor="benefits">Benefits — one per line (3+ to publish, max 12)</label>
                <textarea id="benefits" name="benefits" rows={5} placeholder={"Keeps water cold for 24 hours\nFood-grade 304 steel body\nOne-hand tap dispensing"} className={field} />
              </div>
              <div>
                <label className={label} htmlFor="price">Price (Rs.)</label>
                <input id="price" name="price" inputMode="numeric" placeholder="e.g. 499" className={field} />
                <p className="mt-1 text-xs text-ink/45">A human-set price starts fresh today.</p>
              </div>
              <div>
                <label className={label} htmlFor="mrp">MRP (Rs., optional)</label>
                <input id="mrp" name="mrp" inputMode="numeric" placeholder="e.g. 999" className={field} />
              </div>
              <div>
                <label className={label} htmlFor="categoryId">Category</label>
                <select id="categoryId" name="categoryId" className={field}>
                  {cats.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={label} htmlFor="imageRights">Image rights</label>
                <select id="imageRights" name="imageRights" defaultValue="" className={field}>
                  <option value="">— not confirmed —</option>
                  <option value="OWN">OWN</option>
                  <option value="LICENSED">LICENSED</option>
                  <option value="SUPPLIER_PERMITTED">SUPPLIER</option>
                </select>
              </div>
              <div>
                <label className={label} htmlFor="seoTitle">SEO title (≤ 60 chars)</label>
                <input id="seoTitle" name="seoTitle" maxLength={200} className={field} />
              </div>
              <div>
                <label className={label} htmlFor="seoDescription">SEO description (70–155 chars)</label>
                <input id="seoDescription" name="seoDescription" maxLength={400} className={field} />
              </div>
            </div>
          </section>

          <div className="space-y-8">
            <section className="rounded-[var(--radius-card)] border border-brand-50 bg-white p-6 shadow-card">
              <h2 className="text-lg font-bold text-brand-900">Affiliate link</h2>
              <p className="mt-1 text-sm text-ink/60">
                Where <span className="font-mono text-xs">/go/&lt;slug&gt;</span> will send visitors.
                Must be https and on an allowed host.
              </p>
              <div className="mt-4">
                <label className={label} htmlFor="affiliateUrl">Destination URL (optional here)</label>
                <input
                  id="affiliateUrl"
                  name="affiliateUrl"
                  placeholder="https://www.amazon.in/dp/XXXX?tag=yourtag-21"
                  className={`${field} font-mono text-xs`}
                />
              </div>
              <div className="mt-4 rounded-xl bg-brand-50/70 p-3 text-xs leading-relaxed text-brand-900">
                <p className="font-bold">Allowed hosts right now:</p>
                <p className="mt-1 font-mono">{[...envHosts, ...extraHosts].join(" · ") || "none"}</p>
                <p className="mt-2 text-ink/60">
                  Add more in
                  <Link href="/admin/settings#affiliate" className="mx-1 font-bold text-brand-700 hover:underline">
                    Settings → Affiliate hosts
                  </Link>
                </p>
              </div>
            </section>

            <section className="rounded-[var(--radius-card)] border border-brand-50 bg-white p-6 shadow-card">
              <h2 className="text-lg font-bold text-brand-900">First image</h2>
              <p className="mt-1 text-sm text-ink/60">
                Optional — upload converts to 1000×1250 WebP. Add the other two after saving.
              </p>
              <div className="mt-4">
                <label className={label} htmlFor="file">Image file (PNG / JPG / WebP, max 8 MB)</label>
                <input id="file" name="file" type="file" accept="image/png,image/jpeg,image/webp,image/avif" className={`${field} file:mr-3 file:rounded-lg file:border-0 file:bg-brand-100 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-brand-900`} />
              </div>
              <div className="mt-3">
                <label className={label} htmlFor="alt">Alt text</label>
                <input id="alt" name="alt" maxLength={200} placeholder="Describe the photo (10+ chars)" className={field} />
              </div>
            </section>
          </div>
        </div>
      </ActionForm>
    </div>
  );
}
