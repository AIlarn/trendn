import Link from "next/link";
import { FestivalBar } from "@/components/festival-bar";
import { RevealController } from "@/components/reveal-controller";

/** Left-rail / header nav — our section rail, shared by both. */
const NAV = (
  [
    ["New in", "/new"],
    ["Trending", "/trending"],
    ["Guides", "/guides"],
    ["How we pick", "/how-it-works"],
    ["Contact", "/contact"],
  ] as const
).filter(([l]) => l !== "Contact");

const SOCIALS = (
  [
    ["Instagram", "M12 2.2c3.2 0 3.6 0 4.9.1 1.2.1 1.8.2 2.2.4.6.2 1 .5 1.4.9.4.4.7.8.9 1.4.2.4.4 1 .4 2.2.1 1.3.1 1.7.1 4.9s0 3.6-.1 4.9c-.1 1.2-.2 1.8-.4 2.2-.2.6-.5 1-.9 1.4-.4.4-.8.7-1.4.9-.4.2-1 .4-2.2.4-1.3.1-1.7.1-4.9.1s-3.6 0-4.9-.1c-1.2-.1-1.8-.2-2.2-.4-.6-.2-1-.5-1.4-.9-.4-.4-.7-.8-.9-1.4-.2-.4-.4-1-.4-2.2C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.9c.1-1.2.2-1.8.4-2.2.2-.6.5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.2 1-.4 2.2-.4C8.4 2.2 8.8 2.2 12 2.2Zm0 1.8c-3.1 0-3.5 0-4.8.1-1.1.1-1.5.2-1.8.3-.5.2-.8.4-1 .7-.3.3-.5.6-.7 1-.1.3-.3.7-.3 1.8-.1 1.3-.1 1.7-.1 4.8s0 3.5.1 4.8c.1 1.1.2 1.5.3 1.8.2.5.4.8.7 1 .3.3.6.5 1 .7.3.1.7.3 1.8.3 1.3.1 1.7.1 4.8.1s3.5 0 4.8-.1c1.1-.1 1.5-.2 1.8-.3.5-.2.8-.4 1-.7.3-.3.5-.6.7-1 .1-.3.3-.7.3-1.8.1-1.3.1-1.7.1-4.8s0-3.5-.1-4.8c-.1-1.1-.2-1.5-.3-1.8-.2-.5-.4-.8-.7-1-.3-.3-.6-.5-1-.7-.3-.1-.7-.3-1.8-.3-1.3-.1-1.7-.1-4.8-.1Zm0 3.1a4.9 4.9 0 1 1 0 9.8 4.9 4.9 0 0 1 0-9.8Zm0 1.8a3.1 3.1 0 1 0 0 6.2 3.1 3.1 0 0 0 0-6.2Zm5.2-2.2a1.15 1.15 0 1 1 0 2.3 1.15 1.15 0 0 1 0-2.3Z"],
    ["Facebook", "M13.5 21v-7h2.6l.4-3h-3V9.1c0-.9.3-1.6 1.6-1.6h1.5V4.8c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.3H8v3h2.4v7h3.1Z"],
    ["X (Twitter)", "M17.8 3h3l-6.6 7.6L22 21h-6.1l-4.8-6.3L5.6 21h-3l7.1-8.1L2 3h6.3l4.3 5.7L17.8 3Zm-1.1 16.1h1.7L7.4 4.8H5.6l11.1 14.3Z"],
    ["YouTube", "M22.5 12s0-3.3-.4-4.8c-.2-.9-.9-1.6-1.8-1.8C18.7 5 12 5 12 5s-6.7 0-8.3.4c-.9.2-1.6.9-1.8 1.8C1.5 8.7 1.5 12 1.5 12s0 3.3.4 4.8c.2.9.9 1.6 1.8 1.8 1.6.4 8.3.4 8.3.4s6.7 0 8.3-.4c-.1 0 .1 0 0 0 .9-.2 1.5-.9 1.8-1.8.4-1.5.4-4.8.4-4.8ZM9.8 15.3V8.7l5.7 3.3-5.7 3.3Z"],
  ] as const
);

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-white focus:px-5 focus:py-3 focus:font-bold focus:text-brand-900 focus:shadow-lift"
      >
        Skip to content
      </a>
      {/* seasonal strip — renders nothing outside a festival window */}
      <FestivalBar />
      {/* solid cream header (opaque: a blurred sticky bar forces a full-width
          re-filter on every scroll frame — the #1 source of scroll jank) */}
      <header className="sticky top-0 z-30 border-b border-brand-100 bg-cream shadow-hair">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:h-18 sm:px-6">
          <Link
            href="/"
            className="font-display text-[1.35rem] font-bold tracking-wide text-dark"
            aria-label="trendn.in home"
          >
            trendn<span className="text-tang-500">.</span>in
          </Link>
          <nav aria-label="Primary" className="hidden items-center gap-6 text-meta font-medium text-ink sm:flex">
            {NAV.map(([label, href]) => (
              <Link
                key={href}
                href={href}
                className="underline-offset-8 transition duration-300 ease-out hover:text-brand-600 hover:underline"
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2 sm:gap-3">
            {/* wishlist / saves — visual icon, links to trending */}
            <Link
              href="/trending"
              aria-label="Loved picks"
              className="hidden size-11 items-center justify-center rounded-full text-dark transition hover:bg-brand-50 sm:flex"
            >
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 21s-7.5-4.7-9.7-9.2C.7 8.6 2.7 5 6.2 5c2 0 3.5 1 4.3 2.4h3C14.3 6 15.8 5 17.8 5c3.5 0 5.5 3.6 3.9 6.8C19.5 16.3 12 21 12 21Z" />
              </svg>
            </Link>
            {/* the tangerine contact pill (our one warm accent) */}
            <Link
              href="/contact"
              className="inline-flex min-h-11 items-center justify-center rounded-full bg-tang-500 px-5 text-micro font-bold uppercase tracking-[0.12em] text-ink transition duration-300 ease-out hover:bg-tang-600 hover:text-white"
            >
              Contact us
            </Link>
            {/* mobile menu — zero-JS <details> disclosure */}
            <details className="relative sm:hidden">
              <summary
                className="flex size-11 cursor-pointer list-none items-center justify-center rounded-full text-dark [&::-webkit-details-marker]:hidden"
                aria-label="Open menu"
              >
                <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                  <path d="M4 7h16M4 12h16M4 17h16" />
                </svg>
              </summary>
              <nav
                aria-label="Primary mobile"
                className="absolute right-0 top-full z-40 mt-2 w-48 rounded-2xl bg-white p-2 shadow-float"
              >
                {NAV.map(([label, href]) => (
                  <Link
                    key={href}
                    href={href}
                    className="block rounded-xl px-4 py-3 text-meta font-semibold text-ink transition hover:bg-brand-50 hover:text-brand-700"
                  >
                    {label}
                  </Link>
                ))}
                <Link
                  href="/about"
                  className="block rounded-xl px-4 py-3 text-meta font-semibold text-ink transition hover:bg-brand-50 hover:text-brand-700"
                >
                  About
                </Link>
              </nav>
            </details>
          </div>
        </div>
      </header>

      <main id="main">{children}</main>

      {/* one controller drives every scroll reveal + pauses off-screen
          decorations — mounted once here, never per page/section */}
      <RevealController />

      {/* footer: deep plum, 4 columns, socials, payment marks */}
      <footer className="grain relative mt-[var(--spacing-section)] bg-dark text-brand-100">
        <div className="mx-auto max-w-6xl px-4 pb-10 pt-16 sm:px-6 sm:pt-20">
          {/* brand block */}
          <div className="flex flex-wrap items-start justify-between gap-10">
            <div className="max-w-sm">
              <p className="font-display text-h2 font-bold uppercase leading-none tracking-[0.08em] text-white">
                Trendn<span className="text-tang-500">.</span>in
              </p>
              <p className="kicker mt-3 text-brand-200">Trends, in style</p>
              <p className="mt-5 text-meta leading-relaxed text-brand-100/80">
                The honest index of what India is buying &mdash; real click data, fresh
                prices, no fake urgency. Every pick is checked by a human before it
                earns a place.
              </p>
            </div>
            <ul className="flex gap-3" aria-label="Social">
              {SOCIALS.map(([label, d]) => (
                <li key={label}>
                  <a
                    href="https://www.instagram.com/"
                    aria-label={label}
                    className="flex size-11 items-center justify-center rounded-full border border-white/20 text-brand-100 transition duration-300 ease-out hover:border-tang-500 hover:bg-tang-500 hover:text-ink"
                  >
                    <svg viewBox="0 0 24 24" className="size-4.5" fill="currentColor" aria-hidden="true">
                      <path d={d} />
                    </svg>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* four columns: SHOP / EXPLORE / HELP / CONTACT */}
          <div className="mt-14 grid gap-10 border-t border-white/10 pt-12 sm:grid-cols-2 lg:grid-cols-4">
            <nav aria-label="Shop">
              <p className="kicker text-white">Shop</p>
              <ul className="mt-5 space-y-3 text-meta">
                {(
                  [
                    ["New in", "/new"],
                    ["Trending now", "/trending"],
                    ["Guides library", "/guides"],
                    ["How we pick", "/how-it-works"],
                  ] as const
                ).map(([l, h]) => (
                  <li key={h}>
                    <Link href={h} className="text-brand-100/80 transition hover:text-white hover:underline hover:underline-offset-4">
                      {l}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <nav aria-label="Explore">
              <p className="kicker text-white">Explore</p>
              <ul className="mt-5 space-y-3 text-meta">
                {(
                  [
                    ["About us", "/about"],
                    ["Editorial policy", "/editorial-policy"],
                    ["Affiliate disclosure", "/affiliate-disclosure"],
                    ["Contact us", "/contact"],
                  ] as const
                ).map(([l, h]) => (
                  <li key={h}>
                    <Link href={h} className="text-brand-100/80 transition hover:text-white hover:underline hover:underline-offset-4">
                      {l}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <nav aria-label="Help">
              <p className="kicker text-white">Help</p>
              <ul className="mt-5 space-y-3 text-meta">
                {(
                  [
                    ["Shipping & returns", "/shipping-returns"],
                    ["Grievance officer", "/grievance"],
                    ["Privacy policy", "/privacy-policy"],
                    ["Terms of use", "/terms"],
                  ] as const
                ).map(([l, h]) => (
                  <li key={h}>
                    <Link href={h} className="text-brand-100/80 transition hover:text-white hover:underline hover:underline-offset-4">
                      {l}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <div>
              <p className="kicker text-white">Contact</p>
              <ul className="mt-5 space-y-3 text-meta text-brand-100/80">
                <li>
                  <Link href="/contact" className="transition hover:text-white hover:underline hover:underline-offset-4">
                    Write to us
                  </Link>
                </li>
                <li className="leading-relaxed">
                  Questions, corrections and partnership enquiries all reach the
                  same inbox and are answered in 2&ndash;3 working days.
                </li>
              </ul>
            </div>
          </div>

          {/* payment marks + copyright */}
          <div className="mt-12 flex flex-wrap items-center justify-between gap-6 border-t border-white/10 pt-8">
            <ul className="flex flex-wrap gap-2" aria-label="Payment partners at checkout">
              {["VISA", "Mastercard", "PayPal", "UPI", "RuPay"].map((p) => (
                <li
                  key={p}
                  className="rounded-md border border-white/15 bg-white/5 px-3 py-1.5 text-micro font-bold tracking-[0.08em] text-brand-100/90"
                >
                  {p}
                </li>
              ))}
            </ul>
            <p className="text-micro text-brand-100/70">
              &copy; {new Date().getFullYear()} trendn.in &mdash; prices are set by the
              partner and may change.
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}
