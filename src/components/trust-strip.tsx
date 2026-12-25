// TrustStrip — our service strip: four quiet
// promises with violet icons on a clean white band, divided by hairlines.
import type { ReactNode } from "react";

function Item({ icon, title, note }: { icon: ReactNode; title: string; note: string }) {
  return (
    <div className="flex items-center gap-4">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-meta font-semibold leading-tight text-ink">{title}</p>
        <p className="mt-0.5 truncate text-micro text-ink-70">{note}</p>
      </div>
    </div>
  );
}

export function TrustStrip() {
  return (
    <section aria-label="Shopping promises" className="border-y border-brand-100 bg-white">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-x-8 gap-y-5 px-4 py-8 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <Item
          title="India-wide delivery"
          note="Shipped by our partner DeoDap"
          icon={
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 7h11v8H3zM14 10h4l3 3v2h-7z" />
              <circle cx="7" cy="17.5" r="1.8" />
              <circle cx="17.5" cy="17.5" r="1.8" />
            </svg>
          }
        />
        <Item
          title="Easy returns"
          note="7-day window on most picks"
          icon={
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
            </svg>
          }
        />
        <Item
          title="Secure payments"
          note="Checkout on the seller's site"
          icon={
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 3 4 6v5c0 5 3.4 8.3 8 10 4.6-1.7 8-5 8-10V6l-8-3Z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          }
        />
        <Item
          title="Human-checked picks"
          note="No invented reviews, ever"
          icon={
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="8" r="3.5" />
              <path d="M4.5 20c1-3.5 4-5 7.5-5s6.5 1.5 7.5 5" />
            </svg>
          }
        />
      </div>
    </section>
  );
}
