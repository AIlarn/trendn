import Link from "next/link";
import { cookies } from "next/headers";
import { requireOwner } from "@/lib/security/dal";
import { getAutomation } from "@/lib/automation";
import { dbAdmin } from "@/lib/db/admin";
import { getSiteIntegrations } from "@/lib/settings";
import { FESTIVALS, getActiveFestival } from "@/lib/theme/festival";
import { FESTIVAL_COOKIE } from "@/lib/theme/preview";
import {
  setKillSwitchFormAction,
  setModeAction,
  setGa4Action,
  setGscVerificationAction,
  setExtraHostsAction,
} from "../../actions";

export default async function SettingsPage() {
  const s = await requireOwner(); // settings are owner-only
  const auto = await getAutomation(dbAdmin);
  const autoFestival = getActiveFestival();
  const previewing = (await cookies()).get(FESTIVAL_COOKIE)?.value ?? null;
  const integrations = await getSiteIntegrations();
  const modes = [
    { m: "MANUAL", d: "Sync prices and stock only. Nothing drafted or published automatically." },
    { m: "SEMI", d: "Draft copy, run gates, move to REVIEW. A human clicks Publish. (Default for the first 30 days.)" },
    { m: "AUTO", d: "Publish when every gate passes. Any gate failure falls back to REVIEW." },
  ] as const;

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-brand-900">Settings</h1>
        <p className="mt-1 text-sm text-ink/60">Owner only. Every change is audit-logged.</p>
      </div>

      {/* Automation mode */}
      <section aria-labelledby="mode" className="rounded-[var(--radius-card)] border border-brand-50 bg-white p-6 shadow-card">
        <h2 id="mode" className="text-lg font-bold text-brand-900">
          Automation mode
        </h2>
        <div className="mt-4 space-y-3">
          {modes.map((x) => (
            <form key={x.m} action={setModeAction} className="flex items-start justify-between gap-4 rounded-xl border border-brand-50 p-4">
              <input type="hidden" name="mode" value={x.m} />
              <div>
                <p className="font-bold text-brand-900">
                  {x.m} {auto.mode === x.m && <span className="ml-1 text-xs font-bold text-brand-500">(active)</span>}
                </p>
                <p className="mt-1 text-sm text-ink/70">{x.d}</p>
              </div>
              {auto.mode !== x.m && (
                <button type="submit" className="min-h-10 shrink-0 rounded-xl bg-brand-700 px-4 text-sm font-bold text-white">
                  Activate
                </button>
              )}
            </form>
          ))}
        </div>
      </section>

      {/* Seasonal theme: automatic calendar + preview */}
      <section aria-labelledby="seasonal" className="rounded-[var(--radius-card)] border border-brand-50 bg-white p-6 shadow-card">
        <h2 id="seasonal" className="text-lg font-bold text-brand-900">
          Seasonal theme
        </h2>
        <p className="mt-1 text-sm text-ink/70">
          The site switches its seasonal look automatically on the IST festival calendar —
          Christmas now, then New Year, Lohri, Sankaranti, Republic Day and more through the
          year. No code changes needed: the theme flips by itself on the festival date.
        </p>
        <p className="mt-3 rounded-xl bg-brand-50/70 p-3 text-sm text-brand-900">
          <span className="font-bold">Active right now:</span> {autoFestival ? autoFestival.name : "base Emerald Gazette"}
          {autoFestival ? ` (${autoFestival.when})` : " (no festival window open)"}
          {previewing && <span className="ml-1 font-bold text-tang-600">· previewing: {previewing}</span>}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/api/theme-preview?fest=auto&to=/admin/settings"
            className="min-h-10 rounded-xl border border-brand-700 px-4 py-2.5 text-sm font-bold text-brand-800 transition hover:border-brand-500 hover:bg-brand-50"
          >
            Automatic
          </Link>
          {FESTIVALS.map((f) => (
            <Link
              key={f.id}
              href={`/api/theme-preview?fest=${f.id}&to=/admin/settings`}
              className="min-h-10 rounded-xl border border-brand-100 bg-brand-50/60 px-4 py-2.5 text-sm font-bold text-brand-900 transition hover:border-brand-500"
            >
              {f.name}
            </Link>
          ))}
        </div>
        <p className="mt-3 text-xs text-ink/50">
          A preview pins the theme for 24 hours (this browser only) so every seasonal look can
          be checked. “Automatic” returns to the calendar immediately.
        </p>
      </section>

      {/* Google Analytics 4 */}
      <section aria-labelledby="ga4" className="rounded-[var(--radius-card)] border border-brand-50 bg-white p-6 shadow-card">
        <h2 id="ga4" className="text-lg font-bold text-brand-900">
          Google Analytics 4
        </h2>
        <p className="mt-1 text-sm text-ink/70">
          Paste your GA4 measurement ID — the gtag.js script is injected site-wide with the page
          CSP nonce (no console errors, no blocking). Leave empty to switch analytics off.
        </p>
        <form action={setGa4Action} className="mt-4 flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="ga4-input" className="block text-xs font-bold uppercase tracking-wide text-ink/60">
              Measurement ID
            </label>
            <input
              id="ga4-input"
              name="ga4"
              defaultValue={integrations.ga4Id ?? ""}
              placeholder="G-XXXXXXXXXX"
              pattern="(G-[A-Z0-9]{6,12})?"
              className="mt-1 w-64 rounded-xl border border-brand-100 bg-white px-3 py-2.5 font-mono text-sm text-ink outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-200"
            />
          </div>
          <button type="submit" className="min-h-11 rounded-xl bg-brand-700 px-5 text-sm font-bold text-white">
            Save
          </button>
          <p className="text-xs font-bold text-ink/50">
            {integrations.ga4Id ? `active: ${integrations.ga4Id}` : "not connected"}
          </p>
        </form>
        <p className="mt-3 text-xs text-ink/50">
          Create the property at analytics.google.com → Admin → Data streams → Web →
          trendn.in, copy the G- id.
        </p>
      </section>

      {/* Google Search Console */}
      <section aria-labelledby="gsc" className="rounded-[var(--radius-card)] border border-brand-50 bg-white p-6 shadow-card">
        <h2 id="gsc" className="text-lg font-bold text-brand-900">
          Google Search Console
        </h2>
        <p className="mt-1 text-sm text-ink/70">
          Verification method “HTML tag”: paste only the <code className="font-mono text-xs">content</code>
          value of the meta tag. It is rendered on every page instantly. Also submit
          <Link href="/sitemap.xml" className="mx-1 font-bold text-brand-700 hover:underline">sitemap.xml</Link>
          inside Search Console once verified.
        </p>
        <form action={setGscVerificationAction} className="mt-4 flex flex-wrap items-end gap-3">
          <div className="min-w-64 flex-1">
            <label htmlFor="gsc-input" className="block text-xs font-bold uppercase tracking-wide text-ink/60">
              google-site-verification content
            </label>
            <input
              id="gsc-input"
              name="gsc"
              defaultValue={integrations.gscVerification ?? ""}
              placeholder="e.g. 5c8f3a21b9…"
              className="mt-1 w-full rounded-xl border border-brand-100 bg-white px-3 py-2.5 font-mono text-sm text-ink outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-200"
            />
          </div>
          <button type="submit" className="min-h-11 rounded-xl bg-brand-700 px-5 text-sm font-bold text-white">
            Save
          </button>
          <p className="text-xs font-bold text-ink/50">
            {integrations.gscVerification ? "meta tag live on every page" : "not configured"}
          </p>
        </form>
      </section>

      {/* Affiliate host allowlist */}
      <section id="affiliate" aria-labelledby="affhosts" className="rounded-[var(--radius-card)] border border-brand-50 bg-white p-6 shadow-card">
        <h2 id="affhosts" className="text-lg font-bold text-brand-900">
          Affiliate host allowlist
        </h2>
        <p className="mt-1 text-sm text-ink/70">
          One hostname per line (or comma-separated). Every host here can be used as an affiliate
          destination on any product’s affiliate link — https enforced, redirects stay closed to
          everything else. Wildcards like <code className="font-mono text-xs">*.amazon.in</code> allow subdomains.
        </p>
        <form action={setExtraHostsAction} className="mt-4">
          <textarea
            name="hosts"
            rows={4}
            defaultValue={integrations.extraHosts.join("\n")}
            placeholder={"www.amazon.in\namzn.to\ndl.flipkart.net"}
            className="w-full rounded-xl border border-brand-100 bg-white px-3 py-2.5 font-mono text-sm text-ink outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-200"
          />
          <div className="mt-3 flex items-center gap-3">
            <button type="submit" className="min-h-11 rounded-xl bg-tang-500 px-5 text-sm font-bold text-ink">
              Save allowlist
            </button>
            <p className="text-xs font-bold text-ink/50">
              {integrations.extraHosts.length
                ? `${integrations.extraHosts.length} host${integrations.extraHosts.length > 1 ? "s" : ""} active`
                : "supplier hosts only (env)"}
            </p>
          </div>
        </form>
      </section>

      {/* Kill switch */}
      <section aria-labelledby="kill" className="rounded-[var(--radius-card)] border border-tang-500/40 bg-white p-6 shadow-card">
        <h2 id="kill" className="text-lg font-bold text-brand-900">
          Kill switch
        </h2>
        <p className="mt-1 text-sm text-ink/70">
          One click stops every agent immediately (drafting, publishing, social). Privacy jobs
          (retention) keep running so data still expires on schedule.
        </p>
        <form action={setKillSwitchFormAction} className="mt-4">
          <input type="hidden" name="kill" value={auto.killSwitch ? "off" : "on"} />
          <button
            type="submit"
            className={`min-h-12 rounded-2xl px-6 font-bold shadow-cta transition ${
              auto.killSwitch ? "bg-brand-900 text-white" : "bg-tang-500 text-ink"
            }`}
          >
            {auto.killSwitch ? "Resume agents (turn OFF kill switch)" : "STOP ALL AGENTS (kill switch)"}
          </button>
        </form>
      </section>

      {/* Integration status (never shows tokens) */}
      <section aria-labelledby="integrations" className="rounded-[var(--radius-card)] border border-brand-50 bg-white p-6 shadow-card">
        <h2 id="integrations" className="text-lg font-bold text-brand-900">
          Integrations
        </h2>
        <ul className="mt-3 space-y-2 text-sm">
          <li className="flex items-center justify-between rounded-xl bg-brand-50/60 p-3">
            <span className="font-semibold text-brand-900">Instagram Content Publishing</span>
            <span className="text-xs font-bold text-tang-600">
              {process.env.IG_USER_ID && process.env.IG_TOKEN ? "connected" : "not configured"}
            </span>
          </li>
          <li className="flex items-center justify-between rounded-xl bg-brand-50/60 p-3">
            <span className="font-semibold text-brand-900">Cloudflare Turnstile</span>
            <span className="text-xs font-bold text-tang-600">
              {process.env.TURNSTILE_SECRET_KEY ? "connected" : "not configured (sandbox)"}
            </span>
          </li>
          <li className="flex items-center justify-between rounded-xl bg-brand-50/60 p-3">
            <span className="font-semibold text-brand-900">Cloudflare Access (admin)</span>
            <span className="text-xs font-bold text-tang-600">
              {process.env.CF_ACCESS_TEAM_DOMAIN ? "enforced" : "not configured (sandbox)"}
            </span>
          </li>
          <li className="flex items-center justify-between rounded-xl bg-brand-50/60 p-3">
            <span className="font-semibold text-brand-900">Trend weights</span>
            <span className="text-xs text-ink/60">clicks .40 / momentum .20 / freshness .20 / editorial .20</span>
          </li>
        </ul>
        <p className="mt-3 text-xs text-ink/50">
          Secrets are never displayed. Tokens are stored AES-256-GCM encrypted with AAD binding
          (secret_store) in production.
        </p>
      </section>

      <p className="text-xs text-ink/40">Signed in as owner: {s.user.email}</p>
    </div>
  );
}
