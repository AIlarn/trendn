// Gallery — sticky product gallery: thumbnails, hover-zoom on desktop,
// tap-to-zoom + swipe on mobile. All CSS/Web Animations, reduced-motion safe.
"use client";

import Image from "next/image";
import { useRef, useState } from "react";

export type GalleryImage = { url: string; alt: string; width: number; height: number };

export function Gallery({ images, title }: { images: GalleryImage[]; title: string }) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });
  const touch = useRef<{ x: number; y: number } | null>(null);
  const current = images[active];

  if (!current) return null;

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!zoom) return;
    const r = e.currentTarget.getBoundingClientRect();
    setOrigin({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
  };

  const onTouchStart = (e: React.TouchEvent) => {
    const t0 = e.touches[0];
    if (t0) touch.current = { x: t0.clientX, y: t0.clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (!touch.current) return;
    const t1 = e.changedTouches[0];
    if (!t1) return;
    const dx = t1.clientX - touch.current.x;
    const dy = t1.clientY - touch.current.y;
    touch.current = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
      setActive((v) => (dx < 0 ? Math.min(v + 1, images.length - 1) : Math.max(v - 1, 0)));
    }
  };

  return (
    <div>
      <div
        className="tile-zoom relative aspect-[4/5] w-full cursor-zoom-in shadow-lift"
        onMouseMove={onMove}
        onMouseLeave={() => setZoom(false)}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <button
          type="button"
          aria-label={zoom ? "Zoom out" : "Zoom in on photo"}
          onClick={() => setZoom((v) => !v)}
          className="absolute inset-0 h-full w-full"
        >
          <Image
            src={current.url}
            alt={current.alt}
            width={current.width}
            height={current.height}
            priority
            sizes="(min-width:1024px) 52vw, 100vw"
            className="h-full w-full object-cover transition-transform duration-300 ease-out"
            style={zoom ? { transform: "scale(1.9)", transformOrigin: `${origin.x}% ${origin.y}%` } : undefined}
          />
        </button>
        <span aria-hidden="true" className="pointer-events-none absolute bottom-4 right-4 flex size-11 items-center justify-center rounded-full bg-white/95 text-brand-900 shadow-hair">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M11 8v6M8 11h6M20 20l-3.5-3.5" />
          </svg>
        </span>
        {images.length > 1 ? (
          <span aria-hidden="true" className="pointer-events-none absolute bottom-4 left-4 rounded-full bg-brand-950/70 px-3 py-1 text-micro font-bold text-white md:hidden">
            Swipe for more
          </span>
        ) : null}
      </div>

      {images.length > 1 ? (
        <ul className="mt-3 grid grid-cols-4 gap-3" aria-label="More photos of this product">
          {images.map((im, i) => (
            <li key={im.url}>
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-label={`Photo ${i + 1} of ${images.length}: ${title}`}
                aria-current={i === active}
                className={`tile-zoom block w-full overflow-hidden rounded-xl border-2 transition duration-300 ease-out ${
                  i === active ? "border-brand-700 shadow-hair" : "border-transparent opacity-80 hover:opacity-100"
                }`}
              >
                <Image
                  src={im.url}
                  alt=""
                  width={240}
                  height={300}
                  sizes="120px"
                  className="aspect-[4/5] w-full object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
