import type { Metadata } from "next";
import Link from "next/link";
import { OPERATOR } from "@/lib/content/site";
import { LegalPlaceholder } from "@/components/placeholder";

export const metadata: Metadata = {
  title: "About",
  description:
    "Who is behind trendn.in, how products are chosen, and how the site earns money.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 pt-10">
      <h1 className="text-3xl font-extrabold text-brand-900">About trendn.in</h1>
      <div className="prose prose-rose mt-6 max-w-none">
        <p>
          trendn.in is a small, independent shopping guide. It lists products that are genuinely
          trending - measured by what visitors on this site actually click - and explains each one
          honestly: who it suits, who should skip it, and what to check before buying.
        </p>
        <p>
          The site is run by{" "}
          {OPERATOR.legalName ? OPERATOR.legalName : <LegalPlaceholder label="operator legal name" />},{" "}
          {OPERATOR.address ? OPERATOR.address : <LegalPlaceholder label="operator city and address" />}{" "}
          India. You can reach us on the{" "}
          <Link href="/contact">contact page</Link>.
        </p>
        <h2>How we choose products</h2>
        <p>
          Products enter the catalogue only from supplier data we have terms for. Every page is
          drafted with software assistance and then reviewed by a human editor before it can be
          published; an automated quality gate blocks thin copy, supplier-plagiarised text, missing
          image rights and unverifiable claims. The full method is on{" "}
          <Link href="/how-it-works">how it works</Link> and{" "}
          <Link href="/editorial-policy">editorial policy</Link>.
        </p>
        <h2>How we earn</h2>
        <p>
          Some links are affiliate links: the seller pays us a commission if you buy through them,
          at no extra cost to you. Commission never changes our ranking or our wording, and every
          buy button carries a disclosure next to it. Details on the{" "}
          <Link href="/affiliate-disclosure">affiliate disclosure</Link> page.
        </p>
        <h2>What we are not</h2>
        <p>
          We do not sell, ship or invoice anything, and we do not take payments. Orders, delivery,
          returns and warranty are handled by the seller you buy from. We have not tested every
          product, and we say so on every page rather than pretending otherwise.
        </p>
      </div>
    </div>
  );
}
