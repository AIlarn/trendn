// Validated environment - blueprint ch. 4.4.
// The application refuses to start when a variable is missing or malformed.
// Web and worker need different subsets, so two lazy parsers are exported.
// SANDBOX ADAPTATION: the blueprint's web schema requires Upstash Redis and
// Cloudflare Access variables (production infra). Here those are OPTIONAL:
// when absent, rate limiting falls back to an in-process limiter and the
// Cloudflare Access JWT check is skipped. Secrets (ENCRYPTION_KEY,
// IP_HASH_SECRET) are still REQUIRED and validated at boot.
import { z } from "zod";

const b64Key32 = z
  .string()
  .refine((v) => Buffer.from(v, "base64").length === 32, "must be 32 bytes, base64");

const nonEmpty = z.string().min(1);

const base = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  SITE_URL: z.url().default("http://localhost:3000"),
  MEDIA_URL: z.url().optional(), // production: https://media.trendn.in
  ENCRYPTION_KEY: b64Key32, // AES-256-GCM key for secrets at rest
  IP_HASH_SECRET: z.string().min(32), // HMAC secret for daily-rotating IP hashes
  DATABASE_URL_ADMIN: z.string().min(1),
  DATABASE_URL_PUBLIC: z.string().min(1),
  ALLOWED_OUTBOUND_HOSTS: z.string().transform((s) =>
    s.split(",").map((h) => h.trim().toLowerCase()).filter(Boolean),
  ),
});

const web = base.extend({
  ADMIN_HOST: z.string().optional(), // console.trendn.in (unset in sandbox: same-host admin)
  UPSTASH_REDIS_REST_URL: z.url().optional(),
  UPSTASH_REDIS_REST_TOKEN: nonEmpty.optional(),
  TURNSTILE_SECRET_KEY: nonEmpty.optional(), // unset => contact form runs without the widget
  CF_ACCESS_TEAM_DOMAIN: nonEmpty.optional(),
  CF_ACCESS_AUD: nonEmpty.optional(),
});

const worker = base.extend({
  LLM_MODEL: z.string().default("glm-4.7"),
  IG_GRAPH_VERSION: z.string().regex(/^v\d+\.\d+$/).default("v26.0"),
  IG_MAX_POSTS_PER_DAY: z.coerce.number().int().min(0).max(10).default(2),
});

function parse<T extends z.ZodType>(schema: T, label: string): z.infer<T> {
  const r = schema.safeParse(process.env);
  if (!r.success) {
    // Print variable names only. Never print values.
    throw new Error(`Invalid ${label} environment:\n${z.prettifyError(r.error)}`);
  }
  return r.data;
}

let _web: z.infer<typeof web> | undefined;
let _worker: z.infer<typeof worker> | undefined;

export const webEnv = () => (_web ??= parse(web, "web"));
export const workerEnv = () => (_worker ??= parse(worker, "worker"));

// ENGINEERING RULE: only NEXT_PUBLIC_ variables reach the browser. The
// Turnstile site key is public by design; everything else stays server-side.
