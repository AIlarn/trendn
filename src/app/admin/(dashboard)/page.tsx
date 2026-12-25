import Link from "next/link";
import { requireAdmin } from "@/lib/security/dal";
import { getDashboardStats } from "@/lib/admin/queries";
import { getAutomation } from "@/lib/automation";
import { dbAdmin } from "@/lib/db/admin";
import { runAgentFormAction } from "../actions";

const AGENTS = [
  { id: "trending", label: "Trending", desc: "Rebuild scores from 24h/7d clicks" },
  { id: "price-sync", label: "Price sync", desc: "Refresh prices + stock from the supplier snapshot" },
  { id: "sync", label: "Supplier sync", desc: "Import the supplier CSV (prices/stock)" },
  { id: "social-plan", label: "Social planner", desc: "Plan today's Instagram post" },
  { id: "retention", label: "Retention", desc: "Delete expired data (privacy jobs)" },
] as const;

export default async function AdminDashboard() {
  const s = await requireAdmin();
  const [stats, auto] = await Promise.all([getDashboardStats(), getAutomation(dbAdmin)]);
  const reviewCount = stats.statuses.find((x) => x.status === "REVIEW")?.count ?? 0;
  const draftCount = stats.statuses.find((x) => x.status === "DRAFT")?.count ?? 0;
  const publishedCount = stats.statuses.find((x) => x.status === "PUBLISHED")?.count ?? 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-brand-900">Today at a glance</h1>
        <p className="text-sm text-ink/60">Signed in as {s.user.email}</p>
      </div>

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Clicks, last 24h", value: stats.clicks24 },
          { label: "Clicks, last 7d", value: stats.clicks7 },
          { label: "Published products", value: publishedCount },
          { label: "Awaiting review", value: reviewCount + draftCount },
        ].map((k) => (
          <div key={k.label} className="rounded-[var(--radius-card)] border border-brand-50 bg-white p-5 shadow-card">
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">{k.label}</p>
            <p className="mt-2 font-display text-3xl font-extrabold text-brand-900 tabular">{k.value}</p>
          </div>
        ))}
      </div>

      {/* Automation state + run-now */}
      <section aria-labelledby="agents" className="rounded-[var(--radius-card)] border border-brand-50 bg-white p-5 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="agents" className="text-lg font-bold text-brand-900">
            Agents
          </h2>
          <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-900">
            mode {auto.mode} {auto.killSwitch ? "· KILL SWITCH ON" : ""}
          </span>
        </div>
        <p className="mt-1 text-sm text-ink/60">
          These buttons run the exact worker functions the cron schedule calls (kill switch and
          mode respected). Production runs them on a schedule from a separate worker process.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {AGENTS.map((a) => (
            <form key={a.id} action={runAgentFormAction}>
              <input type="hidden" name="agent" value={a.id} />
              <button
                type="submit"
                disabled={auto.killSwitch}
                className="w-full rounded-xl border border-brand-50 bg-brand-50/60 p-3 text-left transition hover:border-brand-500 disabled:opacity-50"
              >
                <span className="block font-bold text-brand-900">{a.label}</span>
                <span className="mt-1 block text-xs text-ink/60">{a.desc}</span>
              </button>
            </form>
          ))}
        </div>
        {/* Agent health */}
        <div className="mt-5">
          <h3 className="text-sm font-bold text-brand-900">Recent agent runs</h3>
          <ul className="mt-2 divide-y divide-brand-50 text-sm">
            {stats.agents.length === 0 && <li className="py-2 text-ink/50">No runs yet.</li>}
            {stats.agents.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-2">
                <span className="font-semibold text-brand-900">{r.agent}</span>
                <span className="max-w-[55%] truncate text-xs text-ink/60">{r.stats ?? r.error ?? ""}</span>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${
                    r.status === "OK" ? "bg-brand-50 text-brand-900" : r.status === "FAILED" ? "bg-tang-50 text-tang-600" : "bg-ink/10"
                  }`}
                >
                  {r.status}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Top products with real click basis */}
      <section aria-labelledby="top">
        <h2 id="top" className="text-lg font-bold text-brand-900">
          Top 10 products (7-day clicks vs score)
        </h2>
        <div className="mt-3 overflow-x-auto rounded-[var(--radius-card)] border border-brand-50 bg-white shadow-card">
          <table className="w-full text-left text-sm">
            <thead className="bg-brand-50/60 font-semibold text-brand-900">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Score</th>
                <th className="px-4 py-3">Clicks 7d</th>
                <th className="px-4 py-3">Badge basis</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-50/60">
              {stats.top.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3">
                    <Link href={`/product/${p.slug}`} target="_blank" className="font-semibold text-brand-700 hover:underline">
                      {p.title}
                    </Link>
                  </td>
                  <td className="px-4 py-3 tabular">{p.trendScore.toFixed(1)}</td>
                  <td className="px-4 py-3 tabular">{p.clicks7}</td>
                  <td className="px-4 py-3 text-xs text-ink/60">
                    {p.trendReason ? String(p.trendReason.mode) : "n/a"} ·{" "}
                    {String(p.trendReason?.visitors7d ?? 0)} visitors/7d
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
