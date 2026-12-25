// Spotlight — the hero's right side. Auto-rotates the top 5 picks every 5s,
// pauses on hover/focus, honors prefers-reduced-motion (no auto-rotate), and
// keeps full keyboard control (pause/prev/next + dots). CSS-only motion.
"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

const REDUCED_MQ = "(prefers-reduced-motion: reduce)";
function subscribeReduced(cb: () => void) {
  const mq = window.matchMedia(REDUCED_MQ);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

export type SpotlightItem = {
  slug: string;
  title: string;
  category: string;
  price: string | null;
  priceNote: string | null;
  image: { url: string; alt: string; width: number; height: number } | null;
};

export function Spotlight({ items }: { items: SpotlightItem[] }) {
  const [active, setActive] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hoverPaused, setHoverPaused] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const reduced = useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED_MQ).matches,
    () => false,
  );
  const paused = userPaused || hoverPaused;

  const next = useCallback(() => setActive((v) => (v + 1) % items.length), [items.length]);
  const prev = useCallback(() => setActive((v) => (v - 1 + items.length) % items.length), [items.length]);

  useEffect(() => {
    if (paused || reduced || items.length < 2) return;
    const t = setInterval(next, 5000);
    return () => clearInterval(t);
  }, [paused, reduced, items.length, next]);

  const pauseEvents = {
    onMouseEnter: () => setHoverPaused(true),
    onMouseLeave: () => setHoverPaused(false),
    onFocus: () => setHoverPaused(true),
    onBlur: (e: React.FocusEvent) => {
      // keep paused while focus is anywhere inside the spotlight
      if (!rootRef.current?.contains(e.relatedTarget as Node)) setHoverPaused(false);
    },
  };

  const current = items[active];
  if (!current) return null;

  return (
    <div
      ref={rootRef}
      className="relative"
      aria-roledescription="carousel"
      aria-label="Top 5 trending products this week"
      {...pauseEvents}
    >
      {/* the tile */}
      <div className="tile-zoom relative aspect-[4/5] w-full shadow-hero">
        {items.map((it, idx) => (
          <Link
            key={it.slug}
            href={`/product/${it.slug}`}
            aria-hidden={idx !== active}
            tabIndex={idx === active ? 0 : -1}
            aria-label={`${it.title}${it.price ? `, ${it.price}` : ""}`}
            className={`absolute inset-0 transition-opacity duration-500 ease-out ${idx === active ? "opacity-100" : "opacity-0 pointer-events-none"}`}
          >
            {it.image ? (
              <Image
                src={it.image.url}
                alt={it.image.alt}
                width={it.image.width}
                height={it.image.height}
                priority={idx === 0}
                sizes="(min-width:1280px) 40vw, (min-width:768px) 50vw, 100vw"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="h-full w-full bg-brand-100" />
            )}
          </Link>
        ))}

        {/* caption scrim for legibility on busy photos */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-36 bg-gradient-to-t from-brand-950/70 to-transparent" />

        {/* category chip — top-left on mobile, below the rank sticker (controls
            take top-right); desktop keeps it top-right beside the sticker corner */}
        <span className="absolute left-4 top-14 z-10 rounded-full bg-white/95 px-3.5 py-1.5 text-meta font-bold text-brand-900 shadow-hair sm:left-auto sm:right-5 sm:top-6">
          {current.category}
        </span>

        {/* price plate: designed card, not floating text — full width on mobile
            (controls move to the top-right), desktop keeps the right edge clear
            for the control buttons (20 + 44 + 8 + 44 = 116px) */}
        <div className="absolute inset-x-4 bottom-4 z-10 sm:inset-x-auto sm:bottom-5 sm:left-5 sm:right-[7.5rem]">
          <div className="rounded-2xl border border-white/25 bg-brand-950/75 px-3.5 pb-3.5 pt-2.5 sm:px-4 sm:pb-4 sm:pt-3">
            <p className="tabular font-display text-[1.7rem] leading-none text-tang-500 sm:text-h3">
              {current.price ?? "Check price"}
            </p>
            <p className="mt-2 line-clamp-2 break-words text-micro font-semibold leading-snug text-brand-100/85">
              {current.title}
            </p>
          </div>
        </div>

        {/* controls — top-right on mobile, bottom-right on desktop */}
        <div className="absolute right-4 top-4 z-10 flex items-center gap-2 sm:bottom-5 sm:right-5 sm:top-auto">
          <button
            type="button"
            onClick={prev}
            aria-label="Previous product"
            className="flex size-11 items-center justify-center rounded-full border border-white/25 bg-brand-950/90 text-white shadow-hair transition hover:bg-brand-950"
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 6l-6 6 6 6" />
            </svg>
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next product"
            className="flex size-11 items-center justify-center rounded-full border border-white/25 bg-brand-950/90 text-white shadow-hair transition hover:bg-brand-950"
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 6l6 6-6 6" />
            </svg>
          </button>
        </div>
      </div>

      {/* floating rank sticker — half off the plate's corner (outside the
          overflow-hidden tile so it never gets clipped) */}
      <span
        aria-hidden="true"
        className="absolute -left-3 -top-3 z-20 -rotate-6 rounded-xl bg-tang-500 px-3.5 py-2 font-display text-body text-ink shadow-cta"
      >
        #{active + 1}
        <span className="ml-1.5 text-micro font-bold">this week</span>
      </span>

      {/* progress ticks + pause — minimal, sitting on the emerald hero */}
      <div className="mt-4 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          {items.map((it, idx) => (
            <button
              key={it.slug}
              type="button"
              onClick={() => setActive(idx)}
              aria-label={`Show #${idx + 1}: ${it.title}`}
              aria-current={idx === active}
              className="flex size-11 items-center justify-center"
            >
              <span
                aria-hidden="true"
                className={`block rounded-full transition-all duration-300 ease-out ${
                  idx === active ? "h-1.5 w-9 bg-white" : "h-1.5 w-1.5 bg-white/35"
                }`}
              />
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setUserPaused((v) => !v)}
          aria-pressed={userPaused}
          className="flex min-h-11 items-center gap-2 rounded-full border border-white/25 bg-white/5 px-4 text-micro font-bold text-white/85 transition hover:border-white/50 hover:text-white"
        >
          {paused ? (
            <>
              <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
              Play
            </>
          ) : (
            <>
              <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
              Pause
            </>
          )}
          <span className="sr-only">auto-rotation</span>
        </button>
      </div>
    </div>
  );
}
