// Production price-sync hook — POST /api/cron/price-sync
// Protected by a shared secret (CRON_SECRET). When CRON_SECRET is not set
// the route 404s: invisible, unreachable, nothing to probe. In the sandbox
// the in-app worker schedule already runs price-sync, so this stays dark.
import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { workerEnv } from "@/lib/env";
import { dbAdmin } from "@/lib/db/admin";
import { syncPrices } from "@worker/price-sync";

export const dynamic = "force-dynamic";

function authorized(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 16) return false; // unset or weak => dark
  const got = req.headers.get("authorization") ?? "";
  const expect = `Bearer ${secret}`;
  if (got.length !== expect.length) return false;
  return timingSafeEqual(Buffer.from(got), Buffer.from(expect));
}

export async function POST(req: NextRequest) {
  if (!authorized(req)) return new NextResponse(null, { status: 404 });
  try {
    const stats = await syncPrices(dbAdmin, workerEnv().ALLOWED_OUTBOUND_HOSTS);
    return NextResponse.json({ ok: true, stats }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    // never leak internals to a network caller
    return NextResponse.json({ ok: false }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
