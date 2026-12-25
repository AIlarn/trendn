"use client";

import { useActionState } from "react";
import { contactAction, type ContactState } from "./actions";

export function ContactForm() {
  const [state, action, pending] = useActionState<ContactState, FormData>(contactAction, {});
  const turnstileKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  return (
    <div className="rounded-[var(--radius-card)] border border-brand-50 bg-white p-6 shadow-card">
      {state.ok ? (
        <p role="status" className="rounded-xl bg-brand-50 p-4 font-semibold text-brand-900">
          Thank you. Your message has been received and will be deleted automatically after 90
          days.
        </p>
      ) : (
        <form action={action} className="grid gap-4">
          <div>
            <label htmlFor="name" className="text-sm font-semibold text-brand-900">
              Name
            </label>
            <input
              id="name"
              name="name"
              required
              minLength={2}
              maxLength={80}
              autoComplete="name"
              className="mt-1 min-h-11 w-full rounded-xl border border-brand-50 bg-white px-3"
            />
          </div>
          <div>
            <label htmlFor="email" className="text-sm font-semibold text-brand-900">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              maxLength={254}
              autoComplete="email"
              className="mt-1 min-h-11 w-full rounded-xl border border-brand-50 bg-white px-3"
            />
          </div>
          <div>
            <label htmlFor="message" className="text-sm font-semibold text-brand-900">
              Message
            </label>
            <textarea
              id="message"
              name="message"
              required
              minLength={20}
              maxLength={2000}
              rows={6}
              className="mt-1 w-full rounded-xl border border-brand-50 bg-white p-3"
            />
          </div>
          {/* honeypot: hidden from humans, tempting for bots */}
          <div aria-hidden="true" className="hidden">
            <label htmlFor="website">Website</label>
            <input id="website" name="website" tabIndex={-1} autoComplete="off" />
          </div>
          {turnstileKey ? (
            <div className="cf-turnstile" data-sitekey={turnstileKey} data-theme="light" />
          ) : (
            <p className="text-xs text-ink/50">
              Bot protection: honeypot + rate limiting active (Cloudflare Turnstile not
              configured in this environment).
            </p>
          )}
          {state.error && (
            <p role="alert" className="rounded-xl bg-tang-50 p-3 text-sm font-semibold text-tang-600">
              {state.error}
            </p>
          )}
          <button
            type="submit"
            disabled={pending}
            className="min-h-12 justify-self-start rounded-2xl bg-tang-500 px-6 font-bold text-ink shadow-cta transition hover:bg-tang-600 disabled:opacity-60"
          >
            {pending ? "Sending..." : "Send message"}
          </button>
        </form>
      )}
    </div>
  );
}
