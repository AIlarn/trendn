import type { Metadata } from "next";
import Link from "next/link";
import { GUIDES } from "@/lib/content/site";

export const metadata: Metadata = {
  title: "Guides",
  description: "Original buying guides from trendn.in: how to spot deals, what is worth buying, and how this site works.",
  alternates: { canonical: "/guides" },
};

export default function GuidesPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 pt-10">
      <h1 className="text-3xl font-extrabold text-brand-900">Guides</h1>
      <p className="mt-2 text-ink/70">
        Short, original pieces. No sponsored placements, no fluff written for search engines.
      </p>
      <ul className="mt-8 space-y-4">
        {GUIDES.map((g) => (
          <li key={g.slug}>
            <Link
              href={`/guides/${g.slug}`}
              className="block rounded-[var(--radius-card)] border border-brand-50 bg-white p-5 shadow-card transition hover:border-brand-500"
            >
              <h2 className="text-lg font-bold text-brand-900">{g.title}</h2>
              <p className="mt-1 text-sm text-ink/75">{g.summary}</p>
              <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-brand-700">
                {g.minutes} min read
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
