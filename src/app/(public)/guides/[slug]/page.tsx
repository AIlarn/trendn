import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { GUIDES } from "@/lib/content/site";

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const g = GUIDES.find((x) => x.slug === slug);
  if (!g) return { robots: { index: false } };
  return {
    title: g.title,
    description: g.summary,
    alternates: { canonical: `/guides/${g.slug}` },
  };
}

export default async function GuidePage({ params }: Params) {
  const { slug } = await params;
  const g = GUIDES.find((x) => x.slug === slug);
  if (!g) notFound();

  return (
    <article className="mx-auto max-w-3xl px-4 pt-10">
      <nav aria-label="Breadcrumb" className="text-sm text-ink/60">
        <Link href="/">Home</Link> / <Link href="/guides">Guides</Link> /{" "}
        <span aria-current="page">{g.title}</span>
      </nav>
      <h1 className="mt-3 text-3xl font-extrabold leading-tight text-brand-900">{g.title}</h1>
      <p className="mt-2 text-ink/70">{g.summary}</p>
      <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-brand-700">
        {g.minutes} min read
      </p>
      <div className="prose prose-rose mt-6 max-w-none">
        {g.body.map((para, i) => (
          <p key={i}>{para}</p>
        ))}
      </div>
      <nav aria-label="More guides" className="mt-12 flex flex-wrap gap-2">
        {GUIDES.filter((x) => x.slug !== g.slug).map((x) => (
          <Link
            key={x.slug}
            href={`/guides/${x.slug}`}
            className="rounded-full bg-brand-50 px-3 py-1.5 text-sm font-semibold text-brand-900 transition hover:bg-brand-500 hover:text-white"
          >
            {x.title}
          </Link>
        ))}
      </nav>
    </article>
  );
}
