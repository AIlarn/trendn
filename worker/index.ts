import "dotenv/config";

// Worker entry point and schedule - blueprint ch. 11.4.
// SANDBOX NOTE: in this environment the agents are additionally triggerable
// from the admin console ("Run now"), which shares these exact functions, so
// the demo works without a second long-running process. In production run
// `pnpm worker` on a host with no inbound ports, exactly one replica.
import { Cron } from "croner";
import { makeClient } from "@/lib/db/make-client";
import { workerEnv } from "@/lib/env";
import { getAutomation } from "@/lib/automation";
import { rebuildTrending } from "./trending";
import { retention } from "./retention";
import { socialPlanner, socialPublisher, igConfigured } from "./social";
import { importProducts } from "./import-products";
import { syncPrices } from "./price-sync";
import { CsvAdapter } from "@/lib/supplier/csv-adapter";

const env = workerEnv();
const db = makeClient(env.DATABASE_URL_ADMIN);
const TZ = "Asia/Kolkata";

export async function runAgent(
  agent: string,
  fn: () => Promise<Record<string, unknown>>,
  respectKill = true,
): Promise<void> {
  if (respectKill && (await getAutomation(db)).killSwitch) {
    console.log(JSON.stringify({ agent, skipped: "kill_switch" }));
    return;
  }
  const rec = await db.agentRun.create({ data: { agent } });
  try {
    const stats = await fn();
    await db.agentRun.update({
      where: { id: rec.id },
      data: { status: "OK", finishedAt: new Date(), stats: JSON.stringify(stats) },
    });
  } catch (e) {
    // never log secrets or PII
    console.error(JSON.stringify({ agent, evt: "failed", err: String(e).slice(0, 300) }));
    await db.agentRun.update({
      where: { id: rec.id },
      data: { status: "FAILED", finishedAt: new Date(), error: String(e).slice(0, 500) },
    });
  }
}

// protect: true => a run is skipped if the previous one is still running.
const opt = { timezone: TZ, protect: true } as const;
new Cron("*/30 * * * *", opt, () =>
  runAgent("content", async () => {
    // content agent: drafts up to 5 DRAFT products per run into the REVIEW queue
    const drafts = await db.product.findMany({ where: { status: "DRAFT" }, take: 5, select: { id: true } });
    let staged = 0;
    for (const d of drafts) {
      try {
        const { draftAndStage } = await import("./content-agent");
        await draftAndStage(db, d.id, env.LLM_MODEL);
        staged++;
      } catch {
        /* logged by runAgent stats */
      }
    }
    return { staged, considered: drafts.length };
  }),
);
new Cron("0 */6 * * *", opt, () => runAgent("trending", () => rebuildTrending(db)));
// price + stock freshness: applies the freshest supplier snapshot, or a
// bounded direct fetch when the snapshot is stale (see worker/price-sync.ts)
new Cron("45 */6 * * *", opt, () =>
  runAgent("price-sync", () => syncPrices(db, env.ALLOWED_OUTBOUND_HOSTS)),
);
new Cron("30 2 * * *", opt, () =>
  runAgent("sync", () => importProducts(db, new CsvAdapter("data/supplier-catalog.csv"), env.ALLOWED_OUTBOUND_HOSTS)),
);
new Cron("0 8 * * *", opt, () =>
  runAgent("social-plan", async () => {
    const media = env.MEDIA_URL ?? env.SITE_URL;
    return (await socialPlanner(db, media)) as Record<string, unknown>;
  }),
);
new Cron("*/10 * * * *", opt, () =>
  runAgent("social-publish", () => socialPublisher(db, igConfigured(), env.IG_MAX_POSTS_PER_DAY)),
);
// privacy jobs ignore the kill switch
new Cron("15 3 * * *", opt, () => runAgent("retention", () => retention(db), false));

console.log(JSON.stringify({ evt: "worker_started" }));
process.on("SIGTERM", async () => {
  await db.$disconnect();
  process.exit(0);
});
