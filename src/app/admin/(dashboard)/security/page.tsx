import { dbAdmin } from "@/lib/db/admin";
import { requireAdmin } from "@/lib/security/dal";
import { getActiveSessions } from "@/lib/admin/queries";
import { revokeAllSessionsAction } from "../../actions";
import { disableDemoAdminAction } from "./actions";
import { PasswordForm } from "./password-form";
import { TotpEnrollForm } from "./totp-enroll-form";

const DEMO_EMAIL = "admin@trendn.in";

export default async function SecurityPage() {
  const s = await requireAdmin();
  const sessions = await getActiveSessions(s.user.id);
  const demo =
    s.user.email === DEMO_EMAIL
      ? null
      : await dbAdmin.adminUser.findUnique({
          where: { email: DEMO_EMAIL },
          select: { id: true, disabled: true },
        });

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-900">Security</h1>
        <p className="mt-1 text-sm text-ink/60">
          Sessions are opaque tokens stored hashed (SHA-256); a database leak does not yield
          usable sessions. Idle timeout 30 minutes, absolute timeout 12 hours.
        </p>
      </div>

      <section aria-labelledby="pw" className="rounded-[var(--radius-card)] border border-brand-50 bg-white p-6 shadow-card">
        <h2 id="pw" className="text-lg font-bold text-brand-900">
          Change password
        </h2>
        <p className="mt-1 text-sm text-ink/60">
          Rotate the password of the account you are signed in with (
          <span className="font-semibold">{s.user.email}</span>). Changing it signs out every
          other session.
        </p>
        <PasswordForm />
      </section>

      <section aria-labelledby="totp" className="rounded-[var(--radius-card)] border border-brand-50 bg-white p-6 shadow-card">
        <h2 id="totp" className="text-lg font-bold text-brand-900">
          Two-factor authentication
        </h2>
        {s.user.totpEnrolled ? (
          <p className="mt-2 rounded-xl bg-brand-50 p-4 text-sm font-semibold text-brand-900">
            TOTP is enrolled. A 6-digit authenticator code is required at every sign-in.
          </p>
        ) : (
          <TotpEnrollForm />
        )}
      </section>

      {s.user.email === DEMO_EMAIL ? (
        <section className="rounded-[var(--radius-card)] border border-tang-100 bg-tang-50 p-6">
          <h2 className="text-lg font-bold text-tang-600">Demo account</h2>
          <p className="mt-1 text-sm text-ink/70">
            You are signed in as the seeded demo owner. Sign in as the production owner and
            disable this account here before going live (README: the demo login must not stay
            usable in production).
          </p>
        </section>
      ) : (
        demo && (
          <section aria-labelledby="demo" className="rounded-[var(--radius-card)] border border-brand-50 bg-white p-6 shadow-card">
            <h2 id="demo" className="text-lg font-bold text-brand-900">
              Demo account
            </h2>
            {demo.disabled ? (
              <p className="mt-2 rounded-xl bg-brand-50 p-4 text-sm font-semibold text-brand-900">
                {DEMO_EMAIL} is disabled. It can no longer sign in.
              </p>
            ) : (
              <>
                <p className="mt-1 text-sm text-ink/60">
                  {DEMO_EMAIL} is still active. It was created by the local seed with a demo
                  password — disable it before going live.
                </p>
                <form action={disableDemoAdminAction} className="mt-4">
                  <button
                    type="submit"
                    className="min-h-11 rounded-xl border border-tang-500/50 px-4 text-sm font-bold text-tang-600"
                  >
                    Disable {DEMO_EMAIL}
                  </button>
                </form>
              </>
            )}
          </section>
        )
      )}

      <section aria-labelledby="sessions" className="rounded-[var(--radius-card)] border border-brand-50 bg-white p-6 shadow-card">
        <h2 id="sessions" className="text-lg font-bold text-brand-900">
          Active sessions
        </h2>
        <ul className="mt-3 divide-y divide-brand-50 text-sm">
          {sessions.map((x) => (
            <li key={x.id} className="flex items-center justify-between gap-3 py-2">
              <span className="font-mono text-xs text-ink/60">token …{x.tokenHash.slice(0, 8)}</span>
              <span className="text-xs text-ink/60">
                last seen {x.lastSeenAt.toLocaleString("en-IN")} · expires{" "}
                {x.expiresAt.toLocaleTimeString("en-IN")}
              </span>
            </li>
          ))}
        </ul>
        <form action={revokeAllSessionsAction} className="mt-4">
          <button
            type="submit"
            className="min-h-11 rounded-xl border border-tang-500/50 px-4 text-sm font-bold text-tang-600"
          >
            Revoke all sessions and sign out
          </button>
        </form>
      </section>
    </div>
  );
}
