import type { Metadata } from "next";
import { Playfair_Display, Jost } from "next/font/google";
import { connection } from "next/server";
import { headers } from "next/headers";
import Script from "next/script";
import "./globals.css";
import { SITE, SITE_URL } from "@/lib/content/site";
import { getFestivalTheme } from "@/lib/theme/preview";
import { getSiteIntegrations } from "@/lib/settings";

// Playfair Display — the fashion-editorial serif display face (Violet
// Atelier art direction). Jost — the geometric sans workhorse body face.
const display = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
  display: "swap",
});
const sans = Jost({ subsets: ["latin"], variable: "--font-jost", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE.name} - what is actually trending, explained honestly`,
    template: `%s | ${SITE.name}`,
  },
  description: SITE.description,
  applicationName: SITE.name,
  keywords: [
    "trending products India",
    "best gadgets India",
    "home gadgets",
    "kitchen gadgets India",
    "honest product reviews India",
    "what to buy India",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: SITE.name,
    locale: "en_IN",
    title: `${SITE.name} - what is actually trending, explained honestly`,
    description: SITE.description,
    url: SITE_URL,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: `${SITE.name} - ${SITE.tagline}` }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE.name} - what is actually trending, explained honestly`,
    description: SITE.description,
    images: ["/og.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await connection(); // opt into dynamic rendering so the per-request CSP nonce is valid
  // Seasonal theme: resolved on the server (auto IST calendar or the preview
  // cookie). One attribute on <html> drives every festival CSS layer — no
  // client JS, no flash, no layout shift.
  const festival = await getFestivalTheme();
  const [integrations, h] = await Promise.all([getSiteIntegrations(), headers()]);
  // GA needs the per-request CSP nonce so gtag.js is allowed by the strict CSP.
  const nonce = h.get("x-nonce") ?? undefined;
  const ga4 = integrations.ga4Id;

  return (
    <html
      lang="en-IN"
      data-festival={festival?.id ?? undefined}
      className={`${display.variable} ${sans.variable}`}
    >
      <head>
        {/* Next.js already injects <meta charSet="utf-8"/> as the first
            element of <head> — no duplicate here (GTmetrix flagged doubles). */}
        {integrations.gscVerification && (
          <meta name="google-site-verification" content={integrations.gscVerification} />
        )}
      </head>
      <body className="min-h-dvh bg-cream text-ink">
        {children}
        {/* Google Analytics 4 — loaded after hydration, nonce-approved,
            only rendered when the owner has configured a measurement ID. */}
        {ga4 && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${ga4}`}
              strategy="afterInteractive"
              nonce={nonce}
            />
            <Script id="ga4-init" strategy="afterInteractive" nonce={nonce}>
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${ga4}');`}
            </Script>
          </>
        )}
      </body>
    </html>
  );
}
