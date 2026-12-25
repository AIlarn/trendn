import Link from "next/link";
import { requireAdmin } from "@/lib/security/dal";
import { getAutomation } from "@/lib/automation";
import { logoutAction } from "../actions";

const NAV = [
  ["/admin", "Dashboard"],
  ["/admin/review", "Review queue"],
  ["/admin/products", "Products"],
  ["/admin/analytics", "Clicks"],
  ["/admin/social", "Social"],
  ["/admin/settings", "Settings"],
  ["/admin/audit", "Audit"],
  ["/admin/security", "Security"],
] as const;

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const s = await requireAdmin(); // layouts are convenience, not security; pages re-check too
  const auto = await getAutomation(
    (await import("@/lib/db/admin")).dbAdmin,
  );

  return (
    <div className="min-h-dvh bg-brand-50/40">
      {auto.killSwitch && (
        <div role="alert" className="bg-tang-500 px-4 py-2 text-center text-sm font-bold text-ink">
          KILL SWITCH ON - all agents stopped. Re-enable on the Settings page.
        </div>
      )}
      <div className="flex min-h-dvh flex-col">
        <header className="border-b border-brand-700 bg-brand-900 text-brand-50">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
            <div className="flex items-center gap-3">
              <Link href="/admin" className="font-display text-lg font-extrabold">
                trendn<span className="text-tang-500">.</span>in admin
              </Link>
              <span className="rounded-full bg-brand-700 px-2 py-0.5 text-xs font-bold">
                {auto.mode}
              </span>
            </div>
            <div className="flex items-center gap-4 text-sm">
              <Link href="/" target="_blank" className="hidden text-brand-50/70 hover:text-white sm:block">
                View site
              </Link>
              <span className="text-brand-50/70">{s.user.email}</span>
              <form action={logoutAction}>
                <button type="submit" className="rounded-lg bg-brand-700 px-3 py-1.5 font-semibold">
                  Sign out
                </button>
              </form>
            </div>
          </div>
          <nav aria-label="Admin" className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-2 text-sm">
            {NAV.map(([href, label]) => (
              <Link key={href} href={href} className="rounded-lg px-3 py-1.5 font-medium hover:bg-brand-700">
                {label}
              </Link>
            ))}
          </nav>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
      </div>
    </div>
  );
}
