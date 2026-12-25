import { LegalNav, LegalShell, legalMetadata } from "@/components/legal-shell";
import { LegalPlaceholder } from "@/components/placeholder";
import { OPERATOR } from "@/lib/content/site";

export const metadata = legalMetadata(
  "Grievance Officer",
  "/grievance",
  "How to lodge a complaint with trendn.in under applicable Indian law.",
);

export default function GrievancePage() {
  return (
    <>
      <LegalShell
        title="Grievance Officer"
        intro="In accordance with applicable Indian law, complaints and concerns may be sent to:"
      >
        <ul>
          <li>
            Name:{" "}
            {OPERATOR.grievance.name ? OPERATOR.grievance.name : <LegalPlaceholder label="NAME" />}
          </li>
          <li>
            Designation:{" "}
            {OPERATOR.grievance.designation ? OPERATOR.grievance.designation : <LegalPlaceholder label="TITLE" />}
          </li>
          <li>
            Email: {OPERATOR.email ? OPERATOR.email : <LegalPlaceholder label="EMAIL" />}
          </li>
          <li>
            Address:{" "}
            {OPERATOR.address ? OPERATOR.address : <LegalPlaceholder label="ADDRESS" />}
          </li>
          <li>
            Hours:{" "}
            {OPERATOR.grievance.hours ? OPERATOR.grievance.hours : <LegalPlaceholder label="HOURS" />}
          </li>
        </ul>
        <p>
          We acknowledge complaints within 48 hours and aim to resolve them within fifteen working
          days. Please include the page address and a description of the issue.
        </p>
      </LegalShell>
      <LegalNav />
    </>
  );
}
