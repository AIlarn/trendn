import type { Metadata } from "next";
import Link from "next/link";

export function legalMetadata(title: string, path: string, description: string): Metadata {
  return { title, description, alternates: { canonical: path } };
}

export function LegalShell({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-3xl px-4 pt-10">
      <h1 className="text-3xl font-extrabold text-brand-900">{title}</h1>
      {intro ? <p className="mt-2 text-ink/70">{intro}</p> : null}
      <div className="prose prose-rose mt-6 max-w-none">{children}</div>
      <p className="mt-10 rounded-[var(--radius-card)] bg-brand-50 p-4 text-xs leading-5 text-brand-900">
        This is an engineering draft prepared with the site, not legal advice. Have it reviewed by
        an Indian lawyer before launch, and replace every marked placeholder with the real
        operator information.
      </p>
    </div>
  );
}

export const LegalNav = () => (
  <nav aria-label="Legal pages" className="mx-auto mt-12 max-w-3xl px-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
    {(
      [
        ["Privacy Policy", "/privacy-policy"],
        ["Terms", "/terms"],
        ["Affiliate Disclosure", "/affiliate-disclosure"],
        ["Disclaimer", "/disclaimer"],
        ["Cookie Policy", "/cookie-policy"],
        ["Shipping and Returns", "/shipping-returns"],
        ["Grievance", "/grievance"],
        ["Editorial Policy", "/editorial-policy"],
      ] as const
    ).map(([l, h]) => (
      <Link key={h} href={h} className="font-medium text-brand-700 underline-offset-4 hover:underline">
        {l}
      </Link>
    ))}
  </nav>
);
