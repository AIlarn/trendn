// HowWePick — the method, as three numbered rules. On deep emerald the
// numerals glow mint; on beige they sit as oversized ghosts.
import { Reveal } from "@/components/reveal";

const CARDS = [
  {
    n: "01",
    title: "Real clicks only",
    body: "The trend score starts with what visitors actually click. Every click is logged by our own /go redirect — never a supplier dashboard, never a bought list.",
    icon: (
      <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 12l4 2 3-6 3 8 3-5 5 2" />
      </svg>
    ),
  },
  {
    n: "02",
    title: "Momentum, not marketing",
    body: "7-day clicks (log-scaled), 24-hour momentum and freshness do the ranking, plus a small public editorial boost. A supplier pushing a deal cannot buy a place on this page.",
    icon: (
      <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 17l5-6 4 3 5-8 4 5" />
        <path d="M3 21h18" />
      </svg>
    ),
  },
  {
    n: "03",
    title: "Human sign-off",
    body: "Every page is checked against the supplier listing before publishing: price freshness, specs, pros and cons. If we have not tested a product, the page says so.",
    icon: (
      <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="8" r="4" />
        <path d="M5 21c1.5-3.5 4-5 7-5s5.5 1.5 7 5" />
        <path d="M9.5 8l1.5 1.5L15 6" />
      </svg>
    ),
  },
] as const;

export function HowWePick({ variant = "light" }: { variant?: "light" | "dark" }) {
  const dark = variant === "dark";
  return (
    <div className="grid gap-6 md:grid-cols-3 md:gap-8">
      {CARDS.map((c, i) => (
        <Reveal key={c.n} delay={i * 90}>
          <article
            className={`relative h-full overflow-hidden rounded-[var(--radius-card)] p-6 sm:p-7 ${
              dark
                ? "border border-white/10 bg-white/10"
                : "bg-white shadow-lift"
            }`}
          >
            <span
              aria-hidden="true"
              className={`numeral-ghost pointer-events-none absolute right-4 top-3 text-7xl ${
                dark ? "numeral-ghost-dark" : ""
              }`}
            >
              {c.n}
            </span>
            <div className="relative">
              <span
                className={`flex size-12 items-center justify-center rounded-2xl ${
                  dark ? "bg-brand-50/15 text-brand-100" : "bg-brand-50 text-brand-700"
                }`}
              >
                {c.icon}
              </span>
              <h3 className={`mt-4 text-lede font-extrabold ${dark ? "text-white" : "text-brand-950"}`}>
                {c.title}
              </h3>
              <p className={`mt-3 text-meta leading-relaxed ${dark ? "text-brand-100/80" : "text-ink-70"}`}>
                {c.body}
              </p>
            </div>
          </article>
        </Reveal>
      ))}
    </div>
  );
}
