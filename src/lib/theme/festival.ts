// Festival theme engine — the site's seasonal auto-switching layer.
//
// DESIGN CONTRACT
//   • Pure date math, evaluated on the SERVER for every request (pages are
//     dynamic) and stamped on <html data-festival="...">. No client JS, no
//     flash, no CLS, nothing to hydrate.
//   • The base art direction (Emerald Gazette) never changes. A festival
//     re-tints the ONE reserved accent (the tangerine ramp), re-lights the
//     dark hero gradients and switches on one restrained CSS motif.
//   • Windows are inclusive, in IST (Asia/Kolkata) — the audience's calendar.
//   • Fixed-date festivals repeat every year. Lunar festivals (Holi, Diwali)
//     carry verified year maps; years not in the map simply stay on the base
//     theme rather than guessing a wrong date.
//   • Copy stays honest: greetings and pick-lists, never fake countdowns.

export type FestivalId =
  | "christmas"
  | "newyear"
  | "lohri"
  | "sankranti"
  | "republicday"
  | "valentine"
  | "holi"
  | "independenceday"
  | "diwali";

export type Window = { start: [number, number]; end: [number, number] };

export type Festival = {
  id: FestivalId;
  /** display name */
  name: string;
  /** short strip label, uppercase in the UI */
  barKicker: string;
  /** one honest sentence for the announcement strip */
  barMessage: string;
  barCta: string;
  /** chip rendered above the hero headline */
  chip: string;
  /** human description for the admin registry (no secrets, no internals) */
  when: string;
  /** inclusive IST window for fixed-date festivals (month, day) */
  window: Window;
  /**
   * Lunar calendars. Keys are IST years; a year without an entry keeps the
   * base theme (we never guess a festival date).
   *   Holi (Rangwali): 2027-03-22, 2028-03-11, 2029-03-01 (verified)
   *   Diwali: 2026-11-08, 2027-10-29, 2028-10-17, 2029-11-05 (verified)
   */
  years?: Record<number, Window>;
};

export const FESTIVALS: Festival[] = [
  {
    id: "christmas",
    name: "Christmas",
    barKicker: "Christmas week",
    barMessage: "Gift-ready picks, honestly ranked. Prices stay dated and real.",
    barCta: "See the Christmas picks",
    chip: "Christmas week",
    when: "18–26 December, every year",
    window: { start: [12, 18], end: [12, 26] },
  },
  {
    id: "newyear",
    name: "New Year",
    barKicker: "New Year special",
    barMessage: "The first trending drops of the new year, checked the same honest way.",
    barCta: "See what trends first",
    chip: "New Year week",
    when: "27 December – 2 January, every year",
    window: { start: [12, 27], end: [1, 2] }, // crosses the year boundary
  },
  {
    id: "lohri",
    name: "Lohri",
    barKicker: "Lohri",
    barMessage: "Bonfire-season home picks — warm, useful, honestly reviewed.",
    barCta: "See Lohri picks",
    chip: "Lohri",
    when: "11–13 January, every year",
    window: { start: [1, 11], end: [1, 13] },
  },
  {
    id: "sankranti",
    name: "Makar Sankranti",
    barKicker: "Makar Sankranti",
    barMessage: "Kite-season kitchen and home picks for the festival weeks.",
    barCta: "See festival picks",
    chip: "Sankranti",
    when: "14–16 January, every year",
    window: { start: [1, 14], end: [1, 16] },
  },
  {
    id: "republicday",
    name: "Republic Day",
    barKicker: "Republic Day",
    barMessage: "Long-weekend picks, ranked by real clicks — no fake tricolour discounts.",
    barCta: "See the picks",
    chip: "Republic Day week",
    when: "24–26 January, every year",
    window: { start: [1, 24], end: [1, 26] },
  },
  {
    id: "valentine",
    name: "Valentine's week",
    barKicker: "Valentine's week",
    barMessage: "Small, genuinely useful gifts — for them, and for yourself.",
    barCta: "See gifting picks",
    chip: "Valentine's week",
    when: "12–15 February, every year",
    window: { start: [2, 12], end: [2, 15] },
  },
  {
    id: "holi",
    name: "Holi",
    barKicker: "Holi",
    barMessage: "Colour-proof home and cleaning picks, honestly ranked.",
    barCta: "See Holi-ready picks",
    chip: "Holi",
    when: "Two days before Holi to the day after (lunar)",
    window: { start: [3, 2], end: [3, 5] }, // fallback; overridden by the year map
    years: {
      2027: { start: [3, 20], end: [3, 23] },
      2028: { start: [3, 9], end: [3, 12] },
      2029: { start: [2, 27], end: [3, 2] },
    },
  },
  {
    id: "independenceday",
    name: "Independence Day",
    barKicker: "Independence Day",
    barMessage: "Long-weekend picks, ranked by real clicks — no fake tricolour discounts.",
    barCta: "See the picks",
    chip: "Independence Day week",
    when: "13–15 August, every year",
    window: { start: [8, 13], end: [8, 15] },
  },
  {
    id: "diwali",
    name: "Diwali",
    barKicker: "Diwali",
    barMessage: "Diwali prep picks — home, kitchen and gifting, with dated prices.",
    barCta: "See Diwali picks",
    chip: "Diwali",
    when: "Two days before Diwali to the day after (lunar)",
    window: { start: [11, 6], end: [11, 9] }, // fallback; overridden by the year map
    years: {
      2026: { start: [11, 6], end: [11, 9] },
      2027: { start: [10, 27], end: [10, 30] },
      2028: { start: [10, 15], end: [10, 18] },
      2029: { start: [11, 3], end: [11, 6] },
    },
  },
];

export const FESTIVAL_IDS = FESTIVALS.map((f) => f.id) as readonly FestivalId[];

export function festivalById(id: string): Festival | null {
  return FESTIVALS.find((f) => f.id === id) ?? null;
}

/* ------------------------------------------------------------------ */
/* date math                                                           */
/* ------------------------------------------------------------------ */

const md = (m: number, d: number) => m * 100 + d;

/** IST "today" as {year, mmdd} — the whole calendar runs on the audience clock. */
function istToday(now: Date): { y: number; today: number } {
  const ist = new Date(now.getTime() + 5.5 * 3_600_000); // UTC+5:30
  return { y: ist.getUTCFullYear(), today: md(ist.getUTCMonth() + 1, ist.getUTCDate()) };
}

function resolveWindow(f: Festival, year: number): Window {
  if (f.years) return f.years[year] ?? f.window;
  return f.window;
}

function inWindow(w: Window, today: number): boolean {
  const s = md(w.start[0], w.start[1]);
  const e = md(w.end[0], w.end[1]);
  // s > e means the window crosses New Year (e.g. 27 Dec -> 2 Jan)
  return s <= e ? today >= s && today <= e : today >= s || today <= e;
}

// Tiny day-granular memo: concurrent requests within the same IST day share
// one resolution; the boundary flips exactly when IST passes midnight.
let memo: { day: number; val: Festival | null } | null = null;

/** The festival active right now in IST, or null for the base theme. */
export function getActiveFestival(now: Date = new Date()): Festival | null {
  const { y, today } = istToday(now);
  const day = y * 1000 + today;
  if (memo && memo.day === day) return memo.val;
  let val: Festival | null = null;
  for (const f of FESTIVALS) {
    if (inWindow(resolveWindow(f, y), today)) {
      val = f;
      break; // registry order = priority; windows are designed not to overlap
    }
  }
  memo = { day, val };
  return val;
}
