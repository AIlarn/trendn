"use client";

import { useActionState } from "react";
import { changePasswordAction, type PasswordState } from "./actions";

export function PasswordForm() {
  const [state, action, pending] = useActionState<PasswordState, FormData>(changePasswordAction, {});
  return (
    <form action={action} className="mt-4 grid gap-4">
      <div>
        <label htmlFor="current" className="text-sm font-semibold text-brand-900">
          Current password
        </label>
        <input
          id="current"
          name="current"
          type="password"
          required
          autoComplete="current-password"
          className="mt-1 min-h-11 w-full rounded-xl border border-brand-50 bg-white px-3 text-ink"
        />
      </div>
      <div>
        <label htmlFor="next" className="text-sm font-semibold text-brand-900">
          New password <span className="font-normal text-ink/60">(minimum 14 characters)</span>
        </label>
        <input
          id="next"
          name="next"
          type="password"
          required
          minLength={14}
          autoComplete="new-password"
          className="mt-1 min-h-11 w-full rounded-xl border border-brand-50 bg-white px-3 text-ink"
        />
      </div>
      <div>
        <label htmlFor="confirm" className="text-sm font-semibold text-brand-900">
          Repeat new password
        </label>
        <input
          id="confirm"
          name="confirm"
          type="password"
          required
          minLength={14}
          autoComplete="new-password"
          className="mt-1 min-h-11 w-full rounded-xl border border-brand-50 bg-white px-3 text-ink"
        />
      </div>
      {state.error && (
        <p role="alert" className="rounded-xl bg-tang-50 p-3 text-sm font-semibold text-tang-600">
          {state.error}
        </p>
      )}
      {state.ok && (
        <p role="status" className="rounded-xl bg-brand-50 p-3 text-sm font-semibold text-brand-900">
          Password changed. All other sessions were signed out.
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="min-h-11 w-fit rounded-xl bg-brand-900 px-5 text-sm font-bold text-white transition hover:bg-brand-800 disabled:opacity-60"
      >
        {pending ? "Saving..." : "Change password"}
      </button>
    </form>
  );
}
