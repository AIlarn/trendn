import { LegalNav, LegalShell, legalMetadata } from "@/components/legal-shell";

export const metadata = legalMetadata(
  "Cookie Policy",
  "/cookie-policy",
  "Which cookies and similar technologies trendn.in sets, and why.",
);

export default function CookiePolicyPage() {
  return (
    <>
      <LegalShell title="Cookie Policy" intro="A table of every cookie this site sets. Nothing is set that is not listed here.">
        <h2>Cookies we set</h2>
        <div className="not-prose overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-brand-50 font-semibold text-brand-900">
                <th className="py-2 pr-4">Name</th>
                <th className="py-2 pr-4">Purpose</th>
                <th className="py-2 pr-4">Type</th>
                <th className="py-2">Lifetime</th>
              </tr>
            </thead>
            <tbody className="text-ink/80">
              <tr className="border-b border-brand-50/60">
                <td className="py-2 pr-4 font-mono text-xs">tn_sess</td>
                <td className="py-2 pr-4">
                  Administration only. Session cookie for the (non-public) admin console login.
                </td>
                <td className="py-2 pr-4">Strictly necessary</td>
                <td className="py-2">12 hours</td>
              </tr>
              <tr className="border-b border-brand-50/60">
                <td className="py-2 pr-4 font-mono text-xs">trendn_recent</td>
                <td className="py-2 pr-4">
                  Remembers the last products you tapped to buy (public product names only, no
                  personal data), so the homepage can re-offer them with today&rsquo;s re-checked price.
                  Tapping through uses a fresh partner link each time.
                </td>
                <td className="py-2 pr-4">Strictly necessary</td>
                <td className="py-2">180 days</td>
              </tr>
              <tr className="border-b border-brand-50/60">
                <td className="py-2 pr-4 font-mono text-xs">trendn_fest</td>
                <td className="py-2 pr-4">
                  Only when you manually preview a seasonal theme. Remembers that choice while
                  you look around. The automatic calendar needs no cookie.
                </td>
                <td className="py-2 pr-4">Strictly necessary</td>
                <td className="py-2">1 day</td>
              </tr>
              <tr>
                <td className="py-2 pr-4">-</td>
                <td className="py-2 pr-4">
                  No analytics, advertising or social widgets run on the public site. If that
                  changes, this table will list each cookie before it is set.
                </td>
                <td className="py-2 pr-4">-</td>
                <td className="py-2">-</td>
              </tr>
            </tbody>
          </table>
        </div>
        <h2>Similar technologies</h2>
        <p>
          We do not use fingerprinting or cross-site trackers. The visitor counts used by the
          trending score are computed from a keyed, daily-rotating hash of your IP address that
          cannot be reversed to identify you, and the raw IP is never stored (see the{" "}
          <a href="/privacy-policy">privacy policy</a>).
        </p>
        <p>
          Third-party partner sites you reach through our links may set their own cookies under
          their own policies.
        </p>
      </LegalShell>
      <LegalNav />
    </>
  );
}
