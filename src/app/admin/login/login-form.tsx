"use client";

import { useActionState } from "react";
import { loginAction, type LoginState } from "./actions";

export default function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {});
  return (
    <form action={action} className="grid gap-4">
      <div>
        <label htmlFor="email" className="text-sm font-semibold text-brand-50">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="username"
          className="mt-1 min-h-11 w-full rounded-xl border border-brand-700 bg-brand-900 px-3 text-white placeholder:text-brand-50/40"
          placeholder="admin@trendn.in"
        />
      </div>
      <div>
        <label htmlFor="password" className="text-sm font-semibold text-brand-50">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="mt-1 min-h-11 w-full rounded-xl border border-brand-700 bg-brand-900 px-3 text-white"
        />
      </div>
      <div>
        <label htmlFor="code" className="text-sm font-semibold text-brand-50">
          Authenticator code <span className="font-normal text-brand-50/60">(only if enrolled)</span>
        </label>
        <input
          id="code"
          name="code"
          inputMode="numeric"
          pattern="\d{6}"
          maxLength={6}
          autoComplete="one-time-code"
          className="mt-1 min-h-11 w-full rounded-xl border border-brand-700 bg-brand-900 px-3 tabular text-white"
          placeholder="000000"
        />
      </div>
      {state.error && (
        <p role="alert" className="rounded-xl bg-tang-500/15 p-3 text-sm font-semibold text-tang-500">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="min-h-12 rounded-2xl bg-tang-500 px-6 font-bold text-ink shadow-cta transition hover:bg-tang-600 disabled:opacity-60"
      >
        {pending ? "Checking..." : "Sign in"}
      </button>
    </form>
  );
}
