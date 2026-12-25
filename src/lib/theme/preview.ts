// Festival resolution for the web app: automatic calendar + preview cookie.
// The cookie is set by /api/theme-preview (validated against the registry
// there AND here — a tampered value can never inject anything, it just
// falls back to the automatic calendar). httpOnly is unnecessary: nothing
// in the client reads it, and the value is enum-checked server-side.
import { cookies } from "next/headers";
import { getActiveFestival, festivalById, type Festival } from "./festival";

export const FESTIVAL_COOKIE = "trendn_fest";

/**
 * The festival the CURRENT request should render with:
 * preview cookie (validated) > automatic IST calendar.
 */
export async function getFestivalTheme(): Promise<Festival | null> {
  const raw = (await cookies()).get(FESTIVAL_COOKIE)?.value;
  if (raw) {
    const f = festivalById(raw);
    if (f) return f;
  }
  return getActiveFestival();
}
