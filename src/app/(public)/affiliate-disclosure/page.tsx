import { LegalNav, LegalShell, legalMetadata } from "@/components/legal-shell";
import { OPERATOR } from "@/lib/content/site";

export const metadata = legalMetadata(
  "Affiliate Disclosure",
  "/affiliate-disclosure",
  "How trendn.in earns commission from partner links, and why it never changes our rankings.",
);

export default function AffiliateDisclosurePage() {
  return (
    <>
      <LegalShell
        title="Affiliate Disclosure"
        intro="Plain words: when you buy through our links, the seller pays us. Here is exactly how that works."
      >
        <p>
          trendn.in contains affiliate links. When you click a link and buy from the partner, we
          may earn a commission. This comes from the partner and does not increase the price you
          pay.
        </p>
        <p>
          Our editorial choices are not sold: a higher commission does not buy a better ranking,
          and ranking is based on the trend method described at{" "}
          <a href="/how-it-works">/how-it-works</a>.
        </p>
        <p>
          Partner at the time of writing: {OPERATOR.partnerName}. Affiliate links are marked
          &lsquo;sponsored&rsquo; in the page code and a short notice appears near each buy button.
        </p>
        <p>
          If we receive a free sample or any payment for a specific item, we will say so on that
          page.
        </p>
      </LegalShell>
      <LegalNav />
    </>
  );
}
