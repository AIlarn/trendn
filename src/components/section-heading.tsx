// SectionHeading — our style: small caps kicker eyebrow, serif
// title-case heading, quiet lede. `dark` flips for violet panels.
import type { ReactNode } from "react";

export function SectionHeading({
  eyebrow,
  title,
  lede,
  id,
  className = "",
  dark = false,
}: {
  eyebrow?: string;
  title: ReactNode;
  lede?: ReactNode;
  id?: string;
  className?: string;
  dark?: boolean;
}) {
  return (
    <div className={`max-w-2xl ${className}`}>
      {eyebrow ? (
        <p className={`kicker ${dark ? "text-brand-200" : "text-brand-600"}`}>{eyebrow}</p>
      ) : null}
      <h2
        id={id}
        className={`mt-4 font-display text-h2 font-semibold leading-[1.05] ${dark ? "text-white" : "text-dark"}`}
      >
        {title}
      </h2>
      {lede ? (
        <p className={`mt-4 text-lede leading-relaxed ${dark ? "text-brand-100/85" : "text-ink-70"}`}>{lede}</p>
      ) : null}
    </div>
  );
}
