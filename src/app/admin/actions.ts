"use server";

// Admin Server Actions - the pattern - blueprint ch. 11.5:
//   1) authenticate + authorise FIRST (requireAdmin / requireOwner)
//   2) validate input with Zod
//   3) humans cannot bypass the gates either
//   4) audit
// Form-bound actions return Promise<void> (React form contract); results are
// reflected by revalidation. The TOTP enrolment keeps a return value because
// it is driven by a client useActionState form.
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { dbAdmin } from "@/lib/db/admin";
import { webEnv, workerEnv } from "@/lib/env";
import { SITE_URL } from "@/lib/content/site";
import { requireAdmin, requireOwner } from "@/lib/security/dal";
import { audit } from "@/lib/security/audit";
import { destroySession } from "@/lib/security/session";
import { evaluateGates } from "@/lib/gates/gates";
import { getAutomation, saveAutomation } from "@/lib/automation";
import { invalidateMemo } from "@/lib/data/memo";
import { rebuildTrending } from "@worker/trending";
import { retention } from "@worker/retention";
import { importProducts } from "@worker/import-products";
import { syncPrices } from "@worker/price-sync";
import { draftAndStage } from "@worker/content-agent";
import { socialPlanner } from "@worker/social";
import { CsvAdapter } from "@/lib/supplier/csv-adapter";
import { encrypt } from "@/lib/security/crypto";
import { newTotpSecret, totpUri } from "@/lib/security/totp";
import { allOutboundHosts } from "@/lib/outbound";
import {
  saveExtraHosts,
  saveGa4Id,
  saveGscVerification,
} from "@/lib/settings";

const Id = z.string().min(10).max(40);

export async function logoutAction(): Promise<void> {
  const s = await requireAdmin();
  await audit({ actor: s.user.id, action: "logout", entity: "admin_user", entityId: s.user.id });
  await destroySession();
  redirect("/admin/login");
}

export async function publishProductAction(rawId: string): Promise<void> {
  const s = await requireAdmin(); // 1) authenticate + authorise FIRST
  const id = Id.parse(rawId); // 2) validate input
  const p = await dbAdmin.product.findUniqueOrThrow({
    where: { id },
    include: { images: true, outbound: true },
  });
  const gate = evaluateGates({
    // 3) humans cannot bypass the gates either
    title: p.title,
    hook: p.hook,
    descriptionMd: p.descriptionMd,
    benefits: JSON.parse(p.benefits || "[]") as string[],
    sourceText: p.sourceText,
    seoTitle: p.seoTitle,
    seoDescription: p.seoDescription,
    images: p.images,
    imageRights: p.imageRights,
    priceMinor: p.priceMinor,
    priceFetchedAt: p.priceFetchedAt,
    outboundUrl: p.outbound?.url ?? null,
    allowedHosts: await allOutboundHosts(webEnv()),
  });
  if (!gate.ok) {
    // Gates enforce; the review screen shows the reasons.
    await audit({
      actor: s.user.id,
      action: "product.publish_blocked",
      entity: "product",
      entityId: id,
      diff: { reasons: gate.reasons },
    });
    revalidatePath("/admin/review");
    return;
  }
  await dbAdmin.product.update({
    where: { id },
    data: { status: "PUBLISHED", publishedAt: p.publishedAt ?? new Date() },
  });
  invalidateMemo();
  // 4) audit
  await audit({ actor: s.user.id, action: "product.publish", entity: "product", entityId: id });
  revalidatePath("/admin");
  revalidatePath("/admin/review");
}

export async function rejectProductAction(rawId: string): Promise<void> {
  const s = await requireAdmin();
  const id = Id.parse(rawId);
  await dbAdmin.product.update({ where: { id }, data: { status: "ARCHIVED" } });
  await audit({
    actor: s.user.id,
    action: "product.reject",
    entity: "product",
    entityId: id,
    diff: { from: "REVIEW", to: "ARCHIVED" },
  });
  revalidatePath("/admin/review");
}

export async function setBoostAction(rawId: string, formData: FormData): Promise<void> {
  const s = await requireAdmin();
  const id = Id.parse(rawId);
  const b = z.coerce.number().int().min(0).max(20).parse(formData.get("boost"));
  await dbAdmin.product.update({ where: { id }, data: { editorialBoost: b } });
  await audit({
    actor: s.user.id,
    action: "product.boost",
    entity: "product",
    entityId: id,
    diff: { editorialBoost: b },
  });
  revalidatePath("/admin/products");
}

export async function setImageRightsAction(rawId: string, formData: FormData): Promise<void> {
  const s = await requireAdmin();
  const id = Id.parse(rawId);
  const r = z.enum(["", "OWN", "LICENSED", "SUPPLIER_PERMITTED"]).parse(formData.get("rights"));
  await dbAdmin.product.update({ where: { id }, data: { imageRights: r === "" ? null : r } });
  await audit({
    actor: s.user.id,
    action: "product.imagerights",
    entity: "product",
    entityId: id,
    diff: { imageRights: r },
  });
  revalidatePath("/admin/products");
  revalidatePath("/admin/review");
}

export async function archiveProductAction(rawId: string): Promise<void> {
  const s = await requireAdmin();
  const id = Id.parse(rawId);
  await dbAdmin.product.update({ where: { id }, data: { status: "ARCHIVED" } });
  await audit({ actor: s.user.id, action: "product.archive", entity: "product", entityId: id });
  invalidateMemo();
  revalidatePath("/admin/products");
}

/** Run one of the worker agents on demand (same code the cron entry calls). */
export async function runAgentFormAction(formData: FormData): Promise<void> {
  const s = await requireAdmin();
  const agent = z.enum(["trending", "retention", "sync", "social-plan", "price-sync"]).parse(formData.get("agent"));
  const env = workerEnv();
  const auto = await getAutomation(dbAdmin);
  if (auto.killSwitch) return;
  try {
    let stats: Record<string, unknown>;
    if (agent === "trending") stats = await rebuildTrending(dbAdmin);
    else if (agent === "retention") stats = await retention(dbAdmin);
    else if (agent === "price-sync") stats = await syncPrices(dbAdmin, env.ALLOWED_OUTBOUND_HOSTS);
    else if (agent === "sync")
      stats = await importProducts(
        dbAdmin,
        new CsvAdapter("data/supplier-catalog.csv"),
        env.ALLOWED_OUTBOUND_HOSTS,
      );
    else {
      // canonical origin (never a vercel.app deployment URL) for media links
      const media = env.MEDIA_URL ?? SITE_URL;
      stats = (await socialPlanner(dbAdmin, media)) as Record<string, unknown>;
    }
    await dbAdmin.agentRun.create({
      data: { agent, status: "OK", finishedAt: new Date(), stats: JSON.stringify(stats) },
    });
    await audit({ actor: s.user.id, action: `agent.run.${agent}`, entity: "agent_run", entityId: agent });
    invalidateMemo();
  } catch (e) {
    await dbAdmin.agentRun.create({
      data: { agent, status: "FAILED", finishedAt: new Date(), error: String(e).slice(0, 500) },
    });
  }
  revalidatePath("/admin");
}

/** Content agent on one product: drafts copy then moves it to the REVIEW queue. */
export async function draftProductAction(rawId: string): Promise<void> {
  await requireAdmin();
  const id = Id.parse(rawId);
  const auto = await getAutomation(dbAdmin);
  if (auto.killSwitch || auto.mode === "MANUAL") return;
  try {
    await draftAndStage(dbAdmin, id, workerEnv().LLM_MODEL);
    await audit({ actor: "agent:content", action: "product.drafted", entity: "product", entityId: id });
  } catch (e) {
    await dbAdmin.agentRun.create({
      data: {
        agent: "content",
        status: "FAILED",
        finishedAt: new Date(),
        error: String(e).slice(0, 500),
      },
    });
  }
  revalidatePath("/admin/review");
}

export async function setModeAction(formData: FormData): Promise<void> {
  const s = await requireOwner(); // owner only
  const m = z.enum(["MANUAL", "SEMI", "AUTO"]).parse(formData.get("mode"));
  const cur = await getAutomation(dbAdmin);
  await saveAutomation(dbAdmin, { ...cur, mode: m });
  await audit({ actor: s.user.id, action: `automation.mode.${m}`, entity: "setting", entityId: "automation" });
  revalidatePath("/admin/settings");
  revalidatePath("/admin");
}

export async function setKillSwitchFormAction(formData: FormData): Promise<void> {
  const s = await requireOwner(); // owner only
  const on = z.enum(["on", "off"]).parse(formData.get("kill"));
  const cur = await getAutomation(dbAdmin);
  await saveAutomation(dbAdmin, { ...cur, killSwitch: on === "on" });
  await audit({
    actor: s.user.id,
    action: on === "on" ? "automation.kill_on" : "automation.kill_off",
    entity: "setting",
    entityId: "automation",
  });
  revalidatePath("/admin/settings");
  revalidatePath("/admin");
}

export async function approveSocialPostAction(rawId: string): Promise<void> {
  const s = await requireAdmin();
  const id = Id.parse(rawId);
  await dbAdmin.socialPost.update({ where: { id }, data: { status: "QUEUED" } });
  await audit({ actor: s.user.id, action: "social.approve", entity: "social_post", entityId: id });
  revalidatePath("/admin/social");
}

export async function cancelSocialPostAction(rawId: string): Promise<void> {
  const s = await requireAdmin();
  const id = Id.parse(rawId);
  await dbAdmin.socialPost.update({ where: { id }, data: { status: "CANCELLED" } });
  await audit({ actor: s.user.id, action: "social.cancel", entity: "social_post", entityId: id });
  revalidatePath("/admin/social");
}

export async function revokeAllSessionsAction(): Promise<void> {
  const s = await requireAdmin();
  await dbAdmin.adminSession.deleteMany({ where: { userId: s.user.id } });
  await audit({ actor: s.user.id, action: "sessions.revoke_all", entity: "admin_user", entityId: s.user.id });
  redirect("/admin/login");
}

export type TotpState = { uri?: string; error?: string };

/** Enrol TOTP for the signed-in admin. Returns the otpauth URI (shown ONCE). */
export async function enrollTotpAction(): Promise<TotpState> {
  const s = await requireAdmin();
  const secret = newTotpSecret();
  const enc = encrypt(secret, webEnv().ENCRYPTION_KEY, `totp:${s.user.id}`);
  await dbAdmin.adminUser.update({
    where: { id: s.user.id },
    data: { totpSecretEnc: enc, totpLastStep: null },
  });
  await audit({ actor: s.user.id, action: "totp.enrolled", entity: "admin_user", entityId: s.user.id });
  return { uri: totpUri(secret, s.user.email) };
}

/* ============================================================
   Integrations settings (owner only): GA4, Search Console,
   affiliate host allowlist. Every change is audit-logged and
   the 60s memo is invalidated so the site picks it up at once.
   ============================================================ */

export async function setGa4Action(formData: FormData): Promise<void> {
  const s = await requireOwner();
  const raw = z.string().trim().max(60).parse(formData.get("ga4") ?? "");
  const id = raw === "" ? null : z.string().regex(/^G-[A-Z0-9]{6,12}$/).parse(raw.toUpperCase());
  await saveGa4Id(id);
  await audit({
    actor: s.user.id,
    action: id ? "settings.ga4_set" : "settings.ga4_clear",
    entity: "setting",
    entityId: "analytics.ga4_id",
  });
  invalidateMemo();
  revalidatePath("/admin/settings");
  revalidatePath("/", "layout");
}

export async function setGscVerificationAction(formData: FormData): Promise<void> {
  const s = await requireOwner();
  const raw = z.string().trim().max(300).parse(formData.get("gsc") ?? "");
  const token = raw === "" ? null : raw;
  await saveGscVerification(token);
  await audit({
    actor: s.user.id,
    action: token ? "settings.gsc_set" : "settings.gsc_clear",
    entity: "setting",
    entityId: "seo.gsc_verification",
  });
  invalidateMemo();
  revalidatePath("/admin/settings");
  revalidatePath("/", "layout");
}

export async function setExtraHostsAction(formData: FormData): Promise<void> {
  const s = await requireOwner();
  const raw = z.string().max(4000).parse(formData.get("hosts") ?? "");
  const hosts = [
    ...new Set(
      raw
        .split(/[\s,]+/)
        .map((h) => h.trim().toLowerCase())
        .filter((h) => h.length > 3 && h.length < 254 && /^[a-z0-9.*-]+$/.test(h)),
    ),
  ].slice(0, 40);
  await saveExtraHosts(hosts);
  await audit({
    actor: s.user.id,
    action: "settings.outbound_hosts",
    entity: "setting",
    entityId: "outbound.extra_hosts",
    diff: { count: hosts.length },
  });
  invalidateMemo();
  revalidatePath("/admin/settings");
}
