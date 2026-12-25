// Analytics — real affiliate click counts, bot-filtered, straight from the
// ClickEvent table that /go writes on every redirect. No third-party
// dashboard needed: this is the source of truth for "how many people
// actually clicked my affiliate links".
import Link from "next/link";
import { requireAdmin } from "@/lib/security/dal";
import { getClickAnalytics } from "@/lib/admin/queries";

export default async function AnalyticsPage() {
  await requireAdmin();
  const a = await getClickAnalytics();
  const maxN = Math.max(1, ...a.daily.map((d) => d.n));

  const card = "rounded-[var(--radius-card)] border border-brand-50 bg-white p-6 shadow-card";
  const label = "text-xs font-bold uppercase tracking-wide text-ink/55";

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-brand-900">Affiliate clicks</h1>
        <p className="mt-1 text-sm text-ink/60">
          Every outbound click counted when it happens — bots filtered, unique per redirect. This is
          the same data that feeds 40% of the trend score.
        </p>
      </div>

      {/* headline numbers */}
      <div className="grid gap-4 sm:grid-cols-4">
        {[
          ["Total clicks", a.totals.all.toLocaleString("en-IN")],
          ["Last 24 hours", a.totals.last24.toLocaleString("en-IN")],
          ["Last 7 days", a.totals.last7.toLocaleString("en-IN")],
          ["Bot clicks filtered", a.totals.botBlocked.toLocaleString("en-IN")],
        ].map(([k, v]) => (
          <div key={k} className={card}>
            <p className={label}>{k}</p>
            <p className="mt-2 font-display text-h2 font-bold text-brand-900 tabular">{v}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        {/* per-product table */}
        <section className={card} id="products">
          <h2 className="text-lg font-bold text-brand-900">By product</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs font-bold uppercase tracking-wide text-ink/55">
                <tr>
                  <th className="px-2 py-2">Product</th>
                  <th className="px-2 py-2">Affiliate host</th>
                  <th className="px-2 py-2 text-right">24h</th>
                  <th className="px-2 py-2 text-right">7d</th>
                  <th className="px-2 py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-50/70">
                {a.rows.map((r) => (
                  <tr key={r.id} id={`p-${r.id}`} className="align-middle">
                    <td className="px-2 py-2.5">
                      {r.slug ? (
                        <Link href={`/product/${r.slug}`} className="font-semibold text-brand-700 hover:underline">
                          {r.title}
                        </Link>
                      ) : (
                        <span className="text-ink/50">{r.title}</span>
                      )}
                      <p className="text-xs text-ink/45">{r.status}</p>
                    </td>
                    <td className="px-2 py-2.5 font-mono text-xs text-ink/70">{r.host ?? "—"}</td>
                    <td className="px-2 py-2.5 text-right tabular">{r.last24}</td>
                    <td className="px-2 py-2.5 text-right tabular">{r.last7}</td>
                    <td className="px-2 py-2.5 text-right font-bold tabular text-brand-900">{r.total}</td>
                  </tr>
                ))}
                {a.rows.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-2 py-8 text-center text-sm font-semibold text-ink/50">
                      No clicks yet. Clicks appear here the moment someone follows a /go link.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <div className="space-y-8">
          {/* 14-day bar chart, pure CSS */}
          <section className={card}>
            <h2 className="text-lg font-bold text-brand-900">Last 14 days</h2>
            <div className="mt-4 flex h-36 items-end gap-1.5">
              {a.daily.length === 0 && (
                <p className="self-center text-sm font-semibold text-ink/50">No clicks in the window yet.</p>
              )}
              {a.daily.map((d) => (
                <div key={d.day} className="group relative flex-1" title={`${d.day}: ${d.n} clicks`}>
                  <div
                    className="w-full rounded-t-md bg-brand-500 transition group-hover:bg-brand-700"
                    style={{ height: `${Math.max(6, (d.n / maxN) * 100)}%` }}
                  />
                </div>
              ))}
            </div>
            <div className="mt-2 flex justify-between text-xs text-ink/45">
              {a.daily.length > 0 && (
                <>
                  <span>{a.daily[0]!.day}</span>
                  <span>{a.daily[a.daily.length - 1]!.day}</span>
                </>
              )}
            </div>
          </section>

          {/* device + placement + referrer splits */}
          <section className={card}>
            <h2 className="text-lg font-bold text-brand-900">Where clicks come from</h2>
            <dl className="mt-4 space-y-4 text-sm">
              <div>
                <dt className={label}>Device</dt>
                <dd className="mt-1 flex flex-wrap gap-2">
                  {a.devices.map((d) => (
                    <span key={d.device} className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-900">
                      {d.device} · {d.n}
                    </span>
                  ))}
                  {a.devices.length === 0 && <span className="text-ink/50">—</span>}
                </dd>
              </div>
              <div>
                <dt className={label}>Button placement</dt>
                <dd className="mt-1 flex flex-wrap gap-2">
                  {a.placements.map((p) => (
                    <span key={p.placement} className="rounded-full bg-tang-50 px-3 py-1 text-xs font-bold text-tang-700">
                      {p.placement} · {p.n}
                    </span>
                  ))}
                  {a.placements.length === 0 && <span className="text-ink/50">—</span>}
                </dd>
              </div>
              <div>
                <dt className={label}>Top referrers</dt>
                <dd className="mt-1 flex flex-wrap gap-2">
                  {a.referrers.map((r) => (
                    <span key={r.host} className="rounded-full bg-ink/5 px-3 py-1 text-xs font-bold text-ink/70">
                      {r.host} · {r.n}
                    </span>
                  ))}
                  {a.referrers.length === 0 && <span className="text-ink/50">—</span>}
                </dd>
              </div>
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}
