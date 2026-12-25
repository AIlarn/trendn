import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { readSession } from "@/lib/security/session";
import LoginForm from "./login-form";

export const metadata: Metadata = { title: "Admin sign-in", robots: { index: false } };

export default async function LoginPage() {
  if (await readSession()) redirect("/admin");
  return (
    <div className="flex min-h-dvh items-center justify-center bg-brand-900 px-4">
      <div className="w-full max-w-sm rounded-[var(--radius-card)] bg-brand-900 p-8 shadow-card ring-1 ring-brand-700">
        <Link href="/" className="font-display text-xl font-extrabold text-brand-50">
          trendn<span className="text-tang-500">.</span>in
        </Link>
        <p className="mt-1 mb-6 text-sm text-brand-50/60">Admin console - restricted.</p>
        <LoginForm />
        <p className="mt-6 text-xs leading-5 text-brand-50/40">
          Rate limited per IP and per account. Lockout after 8 failures. Sessions expire after 30
          minutes idle. In production this console sits behind Cloudflare Access on its own host.
        </p>
      </div>
    </div>
  );
}
