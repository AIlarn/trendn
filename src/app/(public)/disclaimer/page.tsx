import { LegalNav, LegalShell, legalMetadata } from "@/components/legal-shell";

export const metadata = legalMetadata(
  "Disclaimer",
  "/disclaimer",
  "The limits of the information on trendn.in.",
);

export default function DisclaimerPage() {
  return (
    <>
      <LegalShell title="Disclaimer" intro="What our words can and cannot promise.">
        <p>
          Information on trendn.in is for general guidance only and is not professional, medical,
          legal, electrical-safety or financial advice.
        </p>
        <p>
          Product descriptions are based on information from partners and our own review as stated
          on each page; we have not necessarily tested every product. Images are for illustration.
          Prices and offers are set by the seller and may change or end without notice. Customer
          experience can differ from what is described.
        </p>
      </LegalShell>
      <LegalNav />
    </>
  );
}
