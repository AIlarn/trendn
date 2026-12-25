import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "How we pick trending",
  description:
    "The trendn.in trending score explained in plain language: clicks, momentum, freshness and editorial boost.",
  alternates: { canonical: "/how-it-works" },
};

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 pt-10">
      <h1 className="text-3xl font-extrabold text-brand-900">How we pick trending</h1>
      <p className="mt-2 text-ink/70">The formula, in plain language. No black box.</p>
      <div className="prose prose-rose mt-6 max-w-none">
        <p>
          Every published product carries a <strong>trend score</strong> from 0 to 100. The score
          is rebuilt every six hours from four signals:
        </p>
        <ol>
          <li>
            <strong>Clicks (40%).</strong> How many unique visitors clicked the product link in the
            last 7 days. We count distinct pseudonymous visitor-days (a keyed hash of the IP that
            changes daily - we never store the IP itself), and the count is log-scaled so one viral
            spike cannot flatten everything else. Bots are excluded.
          </li>
          <li>
            <strong>Momentum (20%).</strong> Compares the last 24 hours with the 7-day daily
            average. Something quietly accelerating ranks above something that is just big.
          </li>
          <li>
            <strong>Freshness (20%).</strong> Products added in the last 14 days get the full
            freshness score, because new finds deserve a look before the click data exists.
          </li>
          <li>
            <strong>Editorial boost (20%).</strong> A small hand-set value from 0 to 20. It is the
            only subjective part, it is capped, and we would rather show you it exists than
            pretend the ranking is pure maths.
          </li>
        </ol>
        <h2>Cold start, honestly</h2>
        <p>
          When the whole site has fewer than 200 unique visitor-days in a week, click data is not
          statistically meaningful. Until then the score uses only freshness and editorial boost,
          and the badge on the product says <em>New pick</em> instead of <em>Trending</em>. We
          think that is more honest than showing a &lsquo;trending&rsquo; label built on eleven
          clicks.
        </p>
        <h2>What the score never uses</h2>
        <ul>
          <li>Commission rates. A better-paying product does not rank higher.</li>
          <li>Paid placement. If we ever accept it, the placement will be labelled Sponsored.</li>
          <li>Discount size. A big percentage off is not a quality signal.</li>
        </ul>
        <h2>Why prices carry a date</h2>
        <p>
          We show a price only when our supplier data for that item is under 72 hours old, and the
          page says &lsquo;as on&rsquo; which day. Older than that, the button says{" "}
          <em>check current price</em> and takes you to the seller, because a wrong number is
          worse than no number.
        </p>
        <p>
          Corrections and questions: <Link href="/contact">contact page</Link>. How pages get
          written and corrected: <Link href="/editorial-policy">editorial policy</Link>.
        </p>
      </div>
    </div>
  );
}
