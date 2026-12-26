import Link from "next/link";
import { requireAdmin } from "@/lib/security/dal";
import { getAdminProducts } from "@/lib/admin/queries";
import { setBoostAction, setImageRightsAction } from "../../actions";

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requireAdmin();
  const { status } = await searchParams;
  const products = await getAdminProducts();
  const filtered = status ? products.filter((p) => p.status === status) : products;
  const statuses = ["DRAFT", "REVIEW", "PUBLISHED", "ARCHIVED"] as const;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-900">Products</h1>
          <p className="mt-1 text-sm text-ink/60">
            Full catalogue. Editorial boost (0-20) feeds 20% of the trend score; image rights are a
            publish gate.
          </p>
        </div>
        <Link
          href="/admin/products/new"
          className="rounded-xl bg-tang-500 px-4 py-2.5 text-sm font-bold text-ink shadow-card hover:bg-tang-400"
        >
          ＋ New product
        </Link>
      </div>

      <nav aria-label="Status filter" className="flex flex-wrap gap-2">
        <Link
          href="/admin/products"
          className={`rounded-full px-3 py-1.5 text-sm font-semibold ${!status ? "bg-brand-900 text-white" : "bg-white text-brand-900 border border-brand-50"}`}
        >
          All ({products.length})
        </Link>
        {statuses.map((st) => (
          <Link
            key={st}
            href={`/admin/products?status=${st}`}
            className={`rounded-full px-3 py-1.5 text-sm font-semibold ${
              status === st ? "bg-brand-900 text-white" : "bg-white text-brand-900 border border-brand-50"
            }`}
          >
            {st} ({products.filter((p) => p.status === st).length})
          </Link>
        ))}
        <Link
          href="/admin/analytics"
          className="rounded-full bg-tang-50 px-3 py-1.5 text-sm font-semibold text-tang-700"
        >
          Click analytics →
        </Link>
      </nav>

      <div className="overflow-x-auto rounded-[var(--radius-card)] border border-brand-50 bg-white shadow-card">
        <table className="w-full text-left text-sm">
          <thead className="bg-brand-50/60 font-semibold text-brand-900">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Clicks</th>
              <th className="px-4 py-3">Affiliate</th>
              <th className="px-4 py-3">Score</th>
              <th className="px-4 py-3">Boost (0-20)</th>
              <th className="px-4 py-3">Image rights</th>
              <th className="px-4 py-3">Gates</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-50/60">
            {filtered.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Link href={`/product/${p.slug}`} target="_blank" className="font-semibold text-brand-700 hover:underline">
                      {p.title}
                    </Link>
                    <Link
                      href={`/admin/products/${p.id}`}
                      title="Edit title, description, price, images, affiliate link"
                      className="rounded-lg bg-brand-900 px-2 py-0.5 text-[11px] font-bold text-white hover:bg-brand-700"
                    >
                      edit
                    </Link>
                  </div>
                  <p className="text-xs text-ink/50">
                    {p.category.name} · {p.supplier}:{p.supplierSku}
                  </p>
                </td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-ink/5 px-2 py-0.5 text-xs font-bold">{p.status}</span>
                </td>
                <td className="px-4 py-3 tabular">
                  {p.priceMinor !== null ? `Rs. ${(p.priceMinor / 100).toLocaleString("en-IN")}` : "-"}
                </td>
                <td className="px-4 py-3 tabular">
                  <span className="font-bold text-brand-900">{p.clicksTotal}</span>
                  <span className="text-xs text-ink/50"> ({p.clicks7} 7d)</span>
                </td>
                <td className="px-4 py-3 font-mono text-xs">
                  {p.outboundHost ?? <span className="text-tang-600">none</span>}
                </td>
                <td className="px-4 py-3 tabular">{p.trendScore.toFixed(1)}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1">
                    {[0, 5, 10, 20].map((b) => (
                      <form key={b} action={setBoostAction.bind(null, p.id)}>
                        <input type="hidden" name="boost" value={b} />
                        <button
                          type="submit"
                          title={`Set editorial boost ${b}`}
                          className={`min-h-8 min-w-8 rounded-lg text-xs font-bold ${
                            p.editorialBoost === b ? "bg-brand-900 text-white" : "bg-brand-50 text-brand-900"
                          }`}
                        >
                          {b}
                        </button>
                      </form>
                    ))}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <form action={setImageRightsAction.bind(null, p.id)} className="flex items-center gap-1">
                    <select
                      name="rights"
                      defaultValue={p.imageRights ?? ""}
                      className="min-h-9 rounded-lg border border-brand-50 bg-white px-2 text-xs"
                    >
                      <option value="">-</option>
                      <option value="OWN">OWN</option>
                      <option value="LICENSED">LICENSED</option>
                      <option value="SUPPLIER_PERMITTED">SUPPLIER</option>
                    </select>
                    <button type="submit" className="min-h-9 rounded-lg bg-brand-50 px-2 text-xs font-bold text-brand-900">
                      set
                    </button>
                  </form>
                </td>
                <td className="px-4 py-3">
                  {p.gate.ok ? (
                    <span className="font-bold text-brand-700">pass</span>
                  ) : (
                    <details className="group">
                      <summary className="cursor-pointer list-none font-bold text-tang-600 hover:underline">
                        {p.gate.reasons.length} issue{p.gate.reasons.length > 1 ? "s" : ""} ▾
                      </summary>
                      <ul className="mt-2 w-56 space-y-1 rounded-xl bg-tang-50 p-2 text-[11px] leading-snug text-ink/80">
                        {p.gate.reasons.map((reason) => (
                          <li key={reason} className="flex gap-1">
                            <span aria-hidden className="text-tang-600">•</span>
                            <span>{reason}</span>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
