// DecisionPanel — the product page's right column: trend badge (real numbers
// only), 52px price, "as on" date, 64px tangerine CTA, key benefits and the
// affiliate disclosure. Sticky on desktop.
import { CtaButton } from "@/components/cta-button";
import { TrendBadge } from "@/components/trend-badge";
import type { ProductDetail } from "@/lib/data/products";
import { priceView } from "@/lib/data/products";

function Tick({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2.5 text-meta leading-snug text-ink-70">
      <svg viewBox="0 0 24 24" className="mt-0.5 size-4 shrink-0 text-brand-600" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 13l4 4L19 7" />
      </svg>
      {children}
    </li>
  );
}

export function DecisionPanel({ p, ctaId }: { p: ProductDetail; ctaId: string }) {
  const price = priceView(p);
  const reason = p.trendReason;

  return (
    <section
      aria-labelledby="decision"
      className="rounded-[var(--radius-panel)] bg-white p-6 shadow-float sm:p-8 lg:sticky lg:top-24 lg:self-start"
    >
      <TrendBadge reason={reason} />
      <h1 id="decision" className="mt-4 text-h3 text-brand-950">
        {p.title}
      </h1>
      <p className="mt-3 text-body leading-relaxed text-ink-70">{p.hook}</p>

      <ul className="mt-5 space-y-2">
        {p.benefits.slice(0, 3).map((b) => (
          <Tick key={b}>{b}</Tick>
        ))}
      </ul>

      <div className="mt-6 rounded-[var(--radius-card)] bg-brand-50 p-5 sm:p-6">
        <p className="tabular font-display text-[3.25rem] leading-none text-brand-950">
          {price.show ? price.text : "Check current price"}
        </p>
        {price.show ? (
          <p className="mt-2 text-micro font-medium text-ink-70">
            Price as on{" "}
            {price.asOf.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
            . GST included as per the supplier listing. It may change on the partner site.
          </p>
        ) : (
          <p className="mt-2 text-micro font-medium text-ink-70">
            Our price data is older than 72 hours, so we hide it. The partner page always shows the live price.
          </p>
        )}
        <div id={ctaId} className="mt-5">
          <CtaButton slug={p.slug} placement="decision" full />
        </div>
        <p className="mt-4 text-micro leading-relaxed text-ink-70">
          Affiliate link: we may earn a commission at no extra cost to you. Order, delivery, returns and
          warranty are handled by the seller.
        </p>
      </div>
    </section>
  );
}