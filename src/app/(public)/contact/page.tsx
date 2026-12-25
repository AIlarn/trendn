import type { Metadata } from "next";
import { LegalPlaceholder } from "@/components/placeholder";
import { OPERATOR } from "@/lib/content/site";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = {
  title: "Contact",
  description: "How to reach the trendn.in team: contact form and email.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 pt-10">
      <h1 className="text-3xl font-extrabold text-brand-900">Contact</h1>
      <p className="mt-2 text-ink/70">
        Questions, corrections, a product you think we should look at, or a complaint - send it
        here. We aim to reply within two working days.
      </p>

      <div className="mt-6">
        <ContactForm />
      </div>

      <p className="mt-6 text-sm text-ink/70">
        You can also email{" "}
        {OPERATOR.email ? OPERATOR.email : <LegalPlaceholder label="contact email - set by operator" />}
        . Postal address:{" "}
        {OPERATOR.address ? OPERATOR.address : <LegalPlaceholder label="operator postal address" />}
        . For complaints and grievances, see the{" "}
        <a href="/grievance" className="underline">
          grievance officer
        </a>{" "}
        page.
      </p>
    </div>
  );
}
