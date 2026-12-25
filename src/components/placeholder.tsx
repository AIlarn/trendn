// Visible placeholder for legally required operator details - blueprint ch. 13
// ("Replace every [PLACEHOLDER]"; phase 5 wants them flagged visibly in dev).
// Renders a dashed chip so a reviewer can instantly see what the operator
// must still fill. Search this repo for <LegalPlaceholder to enumerate them.
export function LegalPlaceholder({ label }: { label: string }) {
  return (
    <span className="mx-1 inline-block rounded-md border border-dashed border-tang-600 bg-tang-50 px-2 py-0.5 text-sm font-semibold text-tang-600">
      [{label}]
    </span>
  );
}
