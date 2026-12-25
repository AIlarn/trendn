import { requireAdmin } from "@/lib/security/dal";
import { getAdminProducts } from "@/lib/admin/queries";
import { draftProductAction, publishProductAction, rejectProductAction, setImageRightsAction } from "../../actions";

export default async function ReviewQueuePage() {
  await requireAdmin();
  const products = await getAdminProducts();
  const queue = products.filter((p) => p.status === "DRAFT" || p.status === "REVIEW");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-900">Review queue</h1>
        <p className="mt-1 text-sm text-ink/60">
          AI drafts land here with the supplier text for comparison. The quality gates are
          evaluated on the fly and shown with every reason - the same gates for humans and agents.
        </p>
      </div>

      {queue.length === 0 && (
        <p className="rounded-[var(--radius-card)] border border-brand-50 bg-white p-6 text-sm text-ink/60">
          Queue is empty. Run the supplier sync or the content agent to fill it.
        </p>
      )}

      {queue.map((p) => (
        <article key={p.id} className="rounded-[var(--radius-card)] border border-brand-50 bg-white p-6 shadow-card">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                    p.status === "DRAFT" ? "bg-ink/10 text-ink" : "bg-tang-50 text-tang-600"
                  }`}
                >
                  {p.status}
                </span>
                {p.draftsUsedAI && (
                  <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-900">
                    AI-drafted · human review required
                  </span>
                )}
                <span className="text-xs text-ink/50">{p.category.name}</span>
              </div>
              <h2 className="mt-1 text-lg font-bold text-brand-900">{p.title}</h2>
              {p.hook && <p className="mt-1 max-w-2xl text-sm text-ink/70">{p.hook}</p>}
            </div>
            <div className="text-right text-sm">
              <p className="font-bold text-brand-900 tabular">
                {p.priceMinor !== null ? `Rs. ${(p.priceMinor / 100).toLocaleString("en-IN")}` : "no price"}
              </p>
              <p className="text-xs text-ink/50">{p.imageCount} images · score {p.trendScore.toFixed(1)}</p>
            </div>
          </div>

          {/* Gate results */}
          <div
            className={`mt-4 rounded-xl p-4 text-sm ${
              p.gate.ok ? "bg-brand-50 text-brand-900" : "bg-tang-50 text-tang-600"
            }`}
          >
            <p className="font-bold">
              {p.gate.ok ? "Quality gates: PASS" : "Quality gates: BLOCKED"}
            </p>
            {!p.gate.ok && (
              <ul className="mt-1 list-inside list-disc">
                {p.gate.reasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            )}
          </div>

          {/* Image rights quick-set (a gate requirement) */}
          <form action={setImageRightsAction.bind(null, p.id)} className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <label htmlFor={`rights-${p.id}`} className="font-semibold text-brand-900">
              Image rights:
            </label>
            <select
              id={`rights-${p.id}`}
              name="rights"
              defaultValue={p.imageRights ?? ""}
              className="min-h-10 rounded-lg border border-brand-50 bg-white px-2"
            >
              <option value="">- confirm -</option>
              <option value="OWN">Own photos</option>
              <option value="LICENSED">Licensed</option>
              <option value="SUPPLIER_PERMITTED">Supplier permitted</option>
            </select>
            <button type="submit" className="min-h-10 rounded-lg bg-brand-700 px-3 font-semibold text-white">
              Save
            </button>
          </form>

          {/* Actions */}
          <div className="mt-4 flex flex-wrap gap-3">
            {p.status === "DRAFT" && (
              <form action={draftProductAction.bind(null, p.id)}>
                <button
                  type="submit"
                  className="min-h-11 rounded-xl bg-brand-900 px-4 text-sm font-bold text-white transition hover:bg-brand-700"
                >
                  Draft with AI (content agent)
                </button>
              </form>
            )}
            <form action={publishProductAction.bind(null, p.id)}>
              <button
                type="submit"
                disabled={!p.gate.ok}
                className="min-h-11 rounded-xl bg-tang-500 px-4 text-sm font-bold text-ink shadow-cta transition hover:bg-tang-600 disabled:opacity-50"
                title={p.gate.ok ? "Publish (gates passed)" : "Blocked by quality gates"}
              >
                Publish
              </button>
            </form>
            <form action={rejectProductAction.bind(null, p.id)}>
              <button
                type="submit"
                className="min-h-11 rounded-xl border border-ink/20 px-4 text-sm font-bold text-ink"
              >
                Reject (archive)
              </button>
            </form>
          </div>
        </article>
      ))}
    </div>
  );
}
