// Site settings stored in the Setting table (JSON values), read through the
// 60s memo so the public pages never hammer the DB. Written only by owner
// server actions (audit-logged there).
import "server-only";
import { dbPublic } from "@/lib/db/public";
import { dbAdmin } from "@/lib/db/admin";
import { memo } from "@/lib/data/memo";

const KEY_GA4 = "analytics.ga4_id";
const KEY_GSC = "seo.gsc_verification";
const KEY_HOSTS = "outbound.extra_hosts";

export type SiteIntegrations = {
  /** GA4 measurement id (G-XXXXXXXXXX) or null when analytics is off. */
  ga4Id: string | null;
  /** google-site-verification meta content token, or null. */
  gscVerification: string | null;
  /** Admin-configured affiliate hosts (amazon.in etc), appended to the env
   *  allowlist when validating /go redirects and publish gates. */
  extraHosts: string[];
};

const DEFAULTS: SiteIntegrations = { ga4Id: null, gscVerification: null, extraHosts: [] };

async function readRaw(key: string): Promise<string | null> {
  const row = await dbPublic.setting.findUnique({ where: { key } });
  return row?.value ?? null;
}

/** Public + layout reads (60s memo, DB failures degrade to defaults). */
export async function getSiteIntegrations(): Promise<SiteIntegrations> {
  try {
    return await memo("settings:integrations", 60_000, async () => {
      const [ga4, gsc, hosts] = await Promise.all([
        readRaw(KEY_GA4),
        readRaw(KEY_GSC),
        readRaw(KEY_HOSTS),
      ]);
      return {
        ga4Id: ga4 ? JSON.parse(ga4) : null,
        gscVerification: gsc ? JSON.parse(gsc) : null,
        extraHosts: hosts ? JSON.parse(hosts) : [],
      } satisfies SiteIntegrations;
    });
  } catch {
    return DEFAULTS;
  }
}

async function writeSetting(key: string, value: unknown): Promise<void> {
  await dbAdmin.setting.upsert({
    where: { key },
    create: { key, value: JSON.stringify(value) },
    update: { value: JSON.stringify(value) },
  });
}

/** Owner-only writes used by the admin Settings screen. */
export async function saveGa4Id(id: string | null): Promise<void> {
  await writeSetting(KEY_GA4, id);
}
export async function saveGscVerification(token: string | null): Promise<void> {
  await writeSetting(KEY_GSC, token);
}
export async function saveExtraHosts(hosts: string[]): Promise<void> {
  await writeSetting(KEY_HOSTS, hosts);
}
