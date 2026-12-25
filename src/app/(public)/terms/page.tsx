import { LegalNav, LegalShell, legalMetadata } from "@/components/legal-shell";
import { LegalPlaceholder } from "@/components/placeholder";
import { OPERATOR } from "@/lib/content/site";

export const metadata = legalMetadata(
  "Terms and Conditions",
  "/terms",
  "The rules for using trendn.in.",
);

export default function TermsPage() {
  return (
    <>
      <LegalShell title="Terms and Conditions" intro="The rules for using this site.">
        <h2>Acceptance and eligibility</h2>
        <p>
          By using trendn.in you agree to these terms. You must be at least 18 or have a
          guardian&rsquo;s supervision.
        </p>
        <h2>What the site is</h2>
        <p>
          An information and recommendation website. We do not sell products, take payments or
          ship goods. Purchases happen on third-party partner sites under their terms.
        </p>
        <h2>Accuracy</h2>
        <p>
          We aim for accurate information but prices, availability and specifications are
          controlled by partners and change often. Always confirm on the partner site before
          buying.
        </p>
        <h2>Intellectual property</h2>
        <p>
          Site content, design and code are owned by or licensed to the Operator. Partner and brand
          names belong to their owners. You may share links; you may not scrape or republish
          content at scale without permission.
        </p>
        <h2>Acceptable use</h2>
        <p>
          No unlawful use, no attempts to probe or disrupt the site, no automated abuse of the
          click or contact features.
        </p>
        <h2>Third-party links</h2>
        <p>
          We are not responsible for the content, policies or conduct of third-party sites.
        </p>
        <h2>Disclaimers and limitation of liability</h2>
        <p>
          Provided &lsquo;as is&rsquo;. To the extent permitted by law we are not liable for
          indirect or consequential loss. Nothing limits liability that cannot be limited by law
          (including consumer rights).
        </p>
        <h2>Governing law and disputes</h2>
        <p>
          Laws of India; courts at{" "}
          {OPERATOR.address ? OPERATOR.address : <LegalPlaceholder label="CITY for jurisdiction" />}{" "}
          have jurisdiction.
        </p>
        <h2>Changes and contact</h2>
        <p>
          We may update these terms; continued use means acceptance. Contact{" "}
          {OPERATOR.email ? OPERATOR.email : <LegalPlaceholder label="EMAIL" />}.
        </p>
      </LegalShell>
      <LegalNav />
    </>
  );
}
