import { LegalNav, LegalShell, legalMetadata } from "@/components/legal-shell";
import { LegalPlaceholder } from "@/components/placeholder";
import { OPERATOR } from "@/lib/content/site";

export const metadata = legalMetadata(
  "Editorial Policy",
  "/editorial-policy",
  "How content on trendn.in is made, sourced, reviewed and corrected.",
);

export default function EditorialPolicyPage() {
  return (
    <>
      <LegalShell
        title="Editorial Policy"
        intro="How a page on this site gets written, and what happens when we get something wrong."
      >
        <h2>How products are selected</h2>
        <p>
          By real signals (clicks and visits on this site, new arrivals, editor picks), explained
          at <a href="/how-it-works">/how-it-works</a>.
        </p>
        <h2>How pages are written</h2>
        <p>
          Facts come from the supplier and public specifications; text is drafted with software
          assistance and reviewed by a human editor before publication; claims we cannot support
          are removed. An automated quality gate blocks publication of copied, thin, or
          unverifiable content - the same gate for humans and for automation.
        </p>
        <h2>Testing statement</h2>
        <p>
          Pages say whether we tested the product. If not, we say the page is based on
          specifications and public information.
        </p>
        <h2>Independence</h2>
        <p>
          Commissions do not change rankings. Paid placements, if ever used, will be labelled
          &lsquo;Sponsored&rsquo;.
        </p>
        <h2>Corrections</h2>
        <p>
          Email{" "}
          {OPERATOR.email ? OPERATOR.email : <LegalPlaceholder label="EMAIL" />}; we correct
          material errors promptly and show the update date.
        </p>
        <h2>Images</h2>
        <p>
          Own, licensed or used with supplier permission; if you believe an image infringes your
          rights, contact{" "}
          {OPERATOR.email ? OPERATOR.email : <LegalPlaceholder label="EMAIL" />}.
        </p>
      </LegalShell>
      <LegalNav />
    </>
  );
}
