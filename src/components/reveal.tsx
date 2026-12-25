// Reveal — staggered scroll-in via IntersectionObserver (CSS does the motion).
// Respects prefers-reduced-motion (CSS kills the transform; JS still adds .in).
// ROBUSTNESS: the hidden state (.reveal-anim) is added BY JS on mount, never
// in CSS. If scripts fail to load or hydrate on a slow mobile network, every
// card stays fully visible — SSR content is never hostage to JS.
"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

type Props = {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "section" | "li" | "article";
};

export function Reveal({ children, delay = 0, className = "", as = "div" }: Props) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Already on (or near) screen at hydration: show instantly, no animation —
    // this also prevents any hide-then-flash on slow connections.
    if (el.getBoundingClientRect().top < window.innerHeight + 160) {
      el.classList.add("in");
      return;
    }
    // Below the fold: hide + animate, but ONLY now that JS is confirmed alive.
    el.classList.add("reveal-anim");
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        }
      },
      // reveal ~1 card-height BEFORE the element scrolls into view so fast
      // scrolling never shows late pop-ins (the "janky scroll" feel)
      { threshold: 0.05, rootMargin: "0px 0px 120px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const Tag = as as "div";
  return (
    <Tag
      ref={ref as never}
      className={`reveal ${className}`}
      style={{ "--reveal-delay": `${delay}ms` } as CSSProperties}
    >
      {children}
    </Tag>
  );
}
