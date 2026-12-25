// Theme preview switch — /api/theme-preview?fest=<id>&to=<path>
// Lets the owner (or anyone; it is cosmetic-only) pin a festival look for
// 24h to check each seasonal theme. "auto" returns to the calendar.
// SECURITY: festival ids are enum-validated against the in-code registry
// (never free text), the redirect target must be a same-site path, and the
// route answers no-store. This cannot touch the DB or any other state.
import { NextRequest, NextResponse } from "next/server";
import { FESTIVAL_IDS } from "@/lib/theme/festival";
import { FESTIVAL_COOKIE } from "@/lib/theme/preview";

export const dynamic = "force-dynamic";

function safePath(raw: string | null): string {
  const p = raw ?? "/";
  return p.startsWith("/") && !p.startsWith("//") && !p.includes("\\") ? p : "/";
}

export async function GET(req: NextRequest) {
  const fest = req.nextUrl.searchParams.get("fest");
  const to = safePath(req.nextUrl.searchParams.get("to"));

  const res = NextResponse.redirect(new URL(to, req.url));
  res.headers.set("Cache-Control", "no-store");

  if (fest === "auto" || fest === null) {
    res.cookies.delete(FESTIVAL_COOKIE);
    return res;
  }
  if (!(FESTIVAL_IDS as readonly string[]).includes(fest)) {
    // unknown id: reset to the calendar, never 500 — a theme can't break the site
    res.cookies.delete(FESTIVAL_COOKIE);
    return res;
  }
  res.cookies.set(FESTIVAL_COOKIE, fest, {
    value: fest,
    path: "/",
    maxAge: 60 * 60 * 24, // preview self-clears after a day
    sameSite: "lax",
  });
  return res;
}
