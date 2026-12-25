"use client";

import { useActionState } from "react";
import { enrollTotpAction, type TotpState } from "../../actions";

export function TotpEnrollForm() {
  const [state, action, pending] = useActionState<TotpState, FormData>(enrollTotpAction, {});
  return (
    <div>
      <p className="mt-2 text-sm text-ink/70">
        The demo owner starts without a second factor so the console is easy to review.
        Production rule: mandatory TOTP. Enrol below - from that moment every sign-in needs the
        6-digit code (the login form already asks for it).
      </p>
      <form action={action} className="mt-4">
        <button
          type="submit"
          disabled={pending}
          className="min-h-12 rounded-2xl bg-brand-900 px-5 font-bold text-white transition hover:bg-brand-700 disabled:opacity-60"
        >
          {pending ? "Generating..." : "Enrol TOTP (shows secret once)"}
        </button>
      </form>
      {state.uri && (
        <div className="mt-4 rounded-xl bg-brand-50 p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-brand-700">
            Add this to your authenticator app now (shown once)
          </p>
          <p className="mt-2 break-all font-mono text-xs text-ink/80">{state.uri}</p>
          <p className="mt-2 text-xs text-ink/60">
            Sign out and back in to see the code prompt in action.
          </p>
        </div>
      )}
    </div>
  );
}
