// Primary CTA — the emerald clay pill (reference green pill CTA; white
// text passes AA on #0E6E4A). rel="sponsored nofollow noopener" per
// advertising rules.
type Props = {
  slug: string;
  placement: "hero" | "decision" | "sticky" | "specs" | "card" | "related";
  label?: string;
  full?: boolean;
  size?: "md" | "lg" | "xl";
};

export function CtaButton({
  slug,
  placement,
  label = "Check price and buy",
  full = false,
  size = "lg",
}: Props) {
  return (
    <a
      href={`/go/${slug}?p=${placement}`}
      target="_blank"
      rel="sponsored nofollow noopener"
      className={[
        "btn-primary group inline-flex items-center justify-center gap-2.5 rounded-full font-display font-bold text-white",
        "hover:-translate-y-0.5 active:translate-y-0",
        size === "xl" ? "min-h-16 px-8 text-lede" : size === "lg" ? "min-h-14 px-7 text-body" : "min-h-12 px-5 text-meta",
        full ? "w-full" : "",
      ].join(" ")}
    >
      {label}
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-5 transition-transform duration-300 ease-out group-hover:translate-x-1"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 12h14M13 6l6 6-6 6" />
      </svg>
      <span className="sr-only"> (opens partner site in a new tab, affiliate link)</span>
    </a>
  );
}
