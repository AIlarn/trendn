import { LegalNav, LegalShell, legalMetadata } from "@/components/legal-shell";
import { LegalPlaceholder } from "@/components/placeholder";
import { OPERATOR } from "@/lib/content/site";

export const metadata = legalMetadata(
  "Privacy Policy",
  "/privacy-policy",
  "What data trendn.in collects, why, for how long, and your rights.",
);

export default function PrivacyPolicyPage() {
  return (
    <>
      <LegalShell
        title="Privacy Policy"
        intro="What we collect, why, for how long, and what you can ask us to do about it."
      >
        <h2>Operator</h2>
        <p>
          trendn.in is operated by{" "}
          {OPERATOR.legalName ? OPERATOR.legalName : <LegalPlaceholder label="LEGAL NAME / PROPRIETOR" />},{" "}
          {OPERATOR.address ? OPERATOR.address : <LegalPlaceholder label="ADDRESS" />}, India (the
          &lsquo;Operator&rsquo;, &lsquo;we&rsquo;). Contact:{" "}
          {OPERATOR.email ? OPERATOR.email : <LegalPlaceholder label="EMAIL" />}. Last updated:
          December 2026.
        </p>
        <h2>What we collect and why</h2>
        <p>
          <strong>(1) Visit and click data.</strong> When you click a product link we record a
          pseudonymous identifier derived from your IP address using a keyed hash that changes
          daily, your approximate country, device type (mobile or desktop), the referring website
          and which button you clicked. We do not store your IP address with this record. Purpose:
          to measure which products are useful and to improve the site.
        </p>
        <p>
          <strong>(2) Messages you send us:</strong> name, email and message when you use the
          contact form, to reply to you; deleted automatically after 90 days.
        </p>
        <p>
          <strong>(3) Technical logs:</strong> short-lived server and security logs (for example,
          error reports) to keep the site working and secure.
        </p>
        <p>
          <strong>(4) Analytics:</strong> we currently run no third-party analytics cookies on
          this site; page interest is measured from first-party click records described above. If
          that changes, this page and the cookie policy will say exactly which tool is used and
          what it sets.
        </p>
        <p>
          We do not have user accounts, do not take payments and do not collect payment card or
          address details.
        </p>
        <h2>Legal basis and consent</h2>
        <p>
          We process the contact-form data on the basis of your consent given by submitting the
          form. We process pseudonymous usage data for the legitimate operation and security of the
          site. Where we use non-essential cookies we ask for your consent first.
        </p>
        <h2>Who we share data with</h2>
        <p>
          Service providers acting for us: our network and delivery provider, hosting provider,
          database provider and error-monitoring provider. When you click a product link you leave
          our site and the partner&rsquo;s own privacy policy applies. We do not sell personal
          data.
        </p>
        <h2>Retention</h2>
        <ul>
          <li>Contact messages: 90 days.</li>
          <li>Click records: up to 13 months, after which only aggregated counts remain.</li>
          <li>Security logs: up to 30 days.</li>
          <li>Backups: encrypted and rotate within 30 days.</li>
        </ul>
        <h2>Your rights</h2>
        <p>
          You may ask to access the personal data we hold about you, to correct or erase it, to
          withdraw consent, to nominate another person to exercise your rights in case of death or
          incapacity, and to complain. Email{" "}
          {OPERATOR.email ? OPERATOR.email : <LegalPlaceholder label="EMAIL" />} or the Grievance
          Officer (see <a href="/grievance">/grievance</a>). You may also approach the Data
          Protection Board of India once its complaint process applies to your matter.
        </p>
        <h2>Security</h2>
        <p>
          We use encryption in transit, access controls, separation of administrative systems and
          monitoring. No system is completely secure. If a personal-data breach affects you we will
          notify affected persons and authorities as the law requires.
        </p>
        <h2>Children</h2>
        <p>
          The site is not directed at children under 18 and we do not knowingly collect their
          personal data.
        </p>
        <h2>Changes</h2>
        <p>We will update this page and its date when practices change.</p>
      </LegalShell>
      <LegalNav />
    </>
  );
}
