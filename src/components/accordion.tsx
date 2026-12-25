// Accordion — accessible FAQ: real buttons, aria-expanded + aria-controls,
// smooth grid-rows animation (CSS only, disabled under reduced motion).
"use client";

import { useId, useState } from "react";

export function Accordion({ items, className = "" }: { items: { q: string; a: string }[]; className?: string }) {
  const [open, setOpen] = useState<number | null>(0);
  const base = useId();

  return (
    <div className={`divide-y divide-brand-100 overflow-hidden rounded-[var(--radius-card)] bg-white shadow-lift ${className}`}>
      {items.map((f, i) => {
        const id = `${base}-${i}`;
        const isOpen = open === i;
        return (
          <div key={f.q}>
            <h3 className="m-0">
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`${id}-panel`}
                id={`${id}-btn`}
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left text-body font-bold text-brand-950 transition hover:bg-brand-50 sm:px-6"
              >
                <span>{f.q}</span>
                <span
                  aria-hidden="true"
                  className={`flex size-8 shrink-0 items-center justify-center rounded-full border border-brand-200 text-brand-700 transition-transform duration-300 ease-out ${isOpen ? "rotate-45 bg-brand-50" : ""}`}
                >
                  <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </span>
              </button>
            </h3>
            <div
              id={`${id}-panel`}
              role="region"
              aria-labelledby={`${id}-btn`}
              inert={!isOpen}
              className="grid transition-[grid-template-rows] duration-300 ease-out"
              style={{ gridTemplateRows: isOpen ? "1fr" : "0fr" }}
            >
              <div className="overflow-hidden">
                <p className="px-5 pb-5 text-body leading-relaxed text-ink-70 sm:px-6">{f.a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
