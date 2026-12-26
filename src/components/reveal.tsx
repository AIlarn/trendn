// Reveal — staggered scroll-in. The MOTION is pure CSS (globals.css);
// the WIRING lives in ONE global controller (reveal-controller.tsx)
// mounted once per page in the public layout:
//   - one IntersectionObserver for every .reveal on the page
//   - batched reads before class writes (no layout thrash on mount)
//   - pauses infinite decorative animations while off-screen
// This used to be a client component — one hydration + one observer per
// card (≈28 per page). Now it is a plain server component: zero hydration
// cost, far smaller RSC payload, smoother scrolling.
// ROBUSTNESS: the hidden state (.reveal-anim) is still added BY JS, never
// in CSS. If scripts fail to load or hydrate on a slow mobile network,
// every card stays fully visible — SSR content is never hostage to JS.
import type { CSSProperties, ReactNode } from "react";

type Props = {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "section" | "li" | "article";
};

export function Reveal({ children, delay = 0, className = "", as = "div" }: Props) {
  const Tag = as as "div";
  return (
    <Tag
      className={`reveal ${className}`}
      style={{ "--reveal-delay": `${delay}ms` } as CSSProperties}
    >
      {children}
    </Tag>
  );
}
