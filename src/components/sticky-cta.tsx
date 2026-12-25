// Sticky mobile CTA — appears after the main Decision Panel CTA scrolls away.
// `inert` when hidden => not focusable, not announced.
"use client";

import { useEffect, useState } from "react";

export function StickyCta({
  href,
  price,
  watchId,
  title,
}: {
  href: string;
  price?: string;
  watchId: string;
  title: string;
}) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const el = document.getElementById(watchId);
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => setShow(!!e && !e.isIntersecting && e.boundingClientRect.top < 0),
    );
    io.observe(el);
    return () => io.disconnect();
  }, [watchId]);

  return (
    <div
      inert={!show}
      className={`fixed inset-x-0 bottom-0 z-40 bg-white p-3 shadow-[0_-8px_30px_-12px_rgba(75,35,109,0.25)] transition-transform duration-300 ease-out will-change-transform md:hidden ${
        show ? "translate-y-0" : "translate-y-full"
      }`}
      style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
    >
      <a
        href={href}
        target="_blank"
        rel="sponsored nofollow noopener"
        aria-label={`Check price and buy ${title}`}
        className="btn-primary flex min-h-14 items-center justify-between gap-3 rounded-full px-5 font-display text-body font-bold text-white"
      >
        <span>Check price and buy</span>
        {price ? <span className="tabular">{price}</span> : null}
      </a>
    </div>
  );
}
