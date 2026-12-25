// Automation modes and the kill switch - blueprint ch. 11.1.
// Shared by web and worker; no 'server-only' import.
import { z } from "zod";
import type { PrismaClient } from "@/generated/prisma/client";

export const Mode = z.enum(["MANUAL", "SEMI", "AUTO"]);
export type Mode = z.infer<typeof Mode>;

export const Automation = z.object({
  mode: Mode.default("SEMI"),
  killSwitch: z.boolean().default(false),
  categoryOverrides: z.record(z.string(), Mode).default({}),
});
export type Automation = z.infer<typeof Automation>;

export async function getAutomation(db: PrismaClient): Promise<Automation> {
  const row = await db.setting.findUnique({ where: { key: "automation" } });
  const raw = row?.value ? (JSON.parse(row.value) as unknown) : {};
  const parsed = Automation.safeParse(raw);
  // Fail safe: corrupt settings => most restrictive behaviour.
  return parsed.success ? parsed.data : { mode: "MANUAL", killSwitch: true, categoryOverrides: {} };
}

export async function saveAutomation(db: PrismaClient, a: Automation): Promise<void> {
  await db.setting.upsert({
    where: { key: "automation" },
    create: { key: "automation", value: JSON.stringify(a) },
    update: { value: JSON.stringify(a) },
  });
}

export const effectiveMode = (a: Automation, categorySlug: string): Mode =>
  a.categoryOverrides[categorySlug] ?? a.mode;
