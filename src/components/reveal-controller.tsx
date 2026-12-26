// RevealController — ONE client component (public layout) that drives
// every scroll-reveal and decoration animation on the page:
//
//  1. REVEALS — a single IntersectionObserver for all `.reveal` elements.
//     (Previously each card hydrated its own client component and its own
//     observer — 28× the hydration work on the homepage, and a
//     read/write/read/write classList pattern that forced a layout
//     per card. Here all reads happen first, then all writes.)
//  2. STREAMED SECTIONS — a MutationObserver registers `.reveal` elements
//     that arrive later through <Suspense> streaming (bento, catalogue).
//  3. OFF-SCREEN ANIMATION PAUSE — the festival snowfall, the spinning
//     honesty badge and the marquee run `infinite` animations on layers
//     that stay alive long after they scroll out of view, burning GPU
//     frames and stealing scroll headroom on mid phones. We flip a
//     `data-anim-paused` attribute (CSS: animation-play-state) when the
//     element leaves the viewport, and unpause it just before it returns.
"use client";

import { useEffect } from "react";

const REVEAL_AHEAD = 220; // px below the fold where cards start fading in
const ANIMATORS = ".hero-glow, .spin-slow, .marquee-track, .clay-drift";

export function RevealController() {
  useEffect(() => {
    // One observer for every below-the-fold reveal.
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        }
      },
      { threshold: 0.02, rootMargin: `0px 0px ${REVEAL_AHEAD}px 0px` },
    );

    // One observer that pauses infinite decorations off-screen.
    const pauser = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          (e.target as HTMLElement).toggleAttribute("data-anim-paused", !e.isIntersecting);
        }
      },
      { rootMargin: "96px 0px" },
    );

    const nearFold: HTMLElement[] = [];
    const belowFold: HTMLElement[] = [];

    /** classify a fresh .reveal (read phase) */
    const classify = (el: HTMLElement) => {
      if (el.classList.contains("in") || el.dataset.revealSeen === "1") return;
      el.dataset.revealSeen = "1";
      if (el.getBoundingClientRect().top < window.innerHeight + 160) nearFold.push(el);
      else belowFold.push(el);
    };

    /** apply classification (write phase) */
    const apply = () => {
      for (const el of nearFold.splice(0)) el.classList.add("in");
      for (const el of belowFold.splice(0)) {
        el.classList.add("reveal-anim");
        io.observe(el);
      }
    };

    const watch = (root: HTMLElement) => {
      root
        .querySelectorAll<HTMLElement>(".reveal:not(.in)")
        .forEach((el) => classify(el));
      root.querySelectorAll<HTMLElement>(ANIMATORS).forEach((el) => pauser.observe(el));
    };

    watch(document.body as HTMLElement);
    apply();

    // Sections streamed in after hydration (Suspense) get registered too.
    const mo = new MutationObserver((muts) => {
      let touched = false;
      for (const m of muts) {
        for (const node of m.addedNodes) {
          if (!(node instanceof HTMLElement)) continue;
          if (node.classList.contains("reveal")) classify(node);
          node.querySelectorAll<HTMLElement>(".reveal:not(.in)").forEach(classify);
          node.querySelectorAll<HTMLElement>(ANIMATORS).forEach((el) => pauser.observe(el));
          if (node.classList?.contains?.("hero-glow")) pauser.observe(node);
          touched = true;
        }
      }
      if (touched) apply();
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      pauser.disconnect();
      mo.disconnect();
    };
  }, []);

  return null;
}
