"use client";

// ActionForm — a form driven by a useActionState server action, showing the
// returned { ok, error, message } inline. Keeps every editor form honest:
// no silent failures, no raw server-error pages.
import { useActionState } from "react";
import type { EditState } from "./edit";

type Bound = (state: EditState, formData: FormData) => Promise<EditState>;

export function ActionForm({
  action,
  children,
  className = "",
  submitLabel,
  submitClass = "min-h-10 rounded-xl bg-brand-700 px-5 text-sm font-bold text-white",
  compact = false,
}: {
  action: Bound;
  children: React.ReactNode;
  className?: string;
  submitLabel: string;
  submitClass?: string;
  compact?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className={className}>
      {children}
      {!compact && <div className="mt-4" />}
      <button type="submit" disabled={pending} className={`${submitClass} disabled:opacity-50`}>
        {pending ? "Saving…" : submitLabel}
      </button>
      {state.error && (
        <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
          {state.error}
        </p>
      )}
      {state.ok && state.message && (
        <p role="status" className="mt-3 rounded-xl bg-green-50 px-3 py-2 text-sm font-semibold text-green-800">
          {state.message}
        </p>
      )}
    </form>
  );
}
