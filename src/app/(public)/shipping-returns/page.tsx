import { LegalNav, LegalShell, legalMetadata } from "@/components/legal-shell";
import { OPERATOR } from "@/lib/content/site";

export const metadata = legalMetadata(
  "Shipping, Returns and Refunds",
  "/shipping-returns",
  "Who handles your order when you buy through a trendn.in link.",
);

export default function ShippingReturnsPage() {
  return (
    <>
      <LegalShell
        title="Shipping, Returns and Refunds"
        intro="Short version: we never ship anything. The seller does everything after the click."
      >
        <p>
          trendn.in does not sell, ship or invoice goods and does not process payments. When you
          click &lsquo;Check price and buy&rsquo; you are taken to the seller&rsquo;s website.
        </p>
        <p>
          Shipping, delivery times, returns, replacements, refunds, warranty, invoices and payment
          security are provided by that seller under its policies:{" "}
          <a href={OPERATOR.partnerPolicyUrl} target="_blank" rel="nofollow noopener">
            {OPERATOR.partnerName} policies
          </a>
          .
        </p>
        <p>
          For an order problem contact the seller first. If you need help finding the right
          contact, write to us via the <a href="/contact">contact page</a> and we will try to
          guide you, but we cannot issue refunds or change orders.
        </p>
      </LegalShell>
      <LegalNav />
    </>
  );
}
