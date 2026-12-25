// Buttons — primary is our deep-plum pill (brand-950, white on plum
// passes AAA). Ghost is the secondary. Pill shapes, >= 44px targets.
import Link from "next/link";
import type { ReactNode } from "react";

const base =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-body font-bold transition duration-300 ease-out focus-visible:outline-offset-4";

const variants = {
  primary: "btn-primary hover:-translate-y-0.5 active:translate-y-0",
  ghost:
    "border border-brand-700/25 bg-white/60 text-dark hover:border-brand-700/55 hover:bg-white",
  ghostDark:
    "border border-white/50 bg-white/10 text-white hover:border-white/80 hover:bg-white/20",
} as const;

type Variant = keyof typeof variants;

export function ButtonLink({
  href,
  children,
  variant = "primary",
  className = "",
  size = "md",
  ...rest
}: {
  href: string;
  children: ReactNode;
  variant?: Variant;
  className?: string;
  size?: "md" | "lg";
} & Omit<React.ComponentProps<typeof Link>, "href" | "children" | "className">) {
  return (
    <Link
      href={href}
      className={`${base} ${variants[variant]} ${size === "lg" ? "min-h-14 px-8 text-lede" : ""} ${className}`}
      {...rest}
    >
      {children}
    </Link>
  );
}

export function Button({
  children,
  variant = "primary",
  className = "",
  size = "md",
  ...rest
}: {
  variant?: Variant;
  size?: "md" | "lg";
} & React.ComponentProps<"button">) {
  return (
    <button
      className={`${base} ${variants[variant]} ${size === "lg" ? "min-h-14 px-8 text-lede" : ""} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
