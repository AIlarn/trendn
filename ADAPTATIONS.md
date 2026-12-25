# Sandbox adaptations (deviations from the blueprint)

This build implements the trendn.in Engineering Blueprint v1.0 inside a
single-process sandbox preview. The deviations below are deliberate and
documented so the production build can close each one.

> **Update (2026-12-25):** deviation #1 is closed. The app now runs on
> **Neon Lakebase Postgres** (`@prisma/adapter-pg` + node-postgres, pooled
> connection for traffic, direct connection for `pnpm db:push`), deployed to
> Vercel. The legacy SQLite `prisma/dev.db` remains only as the source for
> the one-time `scripts/migrate-sqlite-to-neon.mjs`.

| # | Blueprint (production) | This build (sandbox) | Why / how to close |
|---|---|---|---|
| 1 | PostgreSQL with least-privilege roles `web_ro` / `admin_rw` (ch. 5.3, `sql/roles.sql`) | **CLOSED:** Neon Postgres via `@prisma/adapter-pg` (pooled URL) | Role separation is still enforced at the application layer (DTO selects in `src/lib/data/*`, `requireAdmin()` before every admin query). To fully close: run `sql/roles.sql` on Neon and set per-role `DATABASE_URL`s. |
| 2 | Prisma enums, `Json` columns, scalar lists | `String` columns + JSON serialisation, parsed only inside the DTO layer | SQLite supports none of the three. Schema comments mark each column. |
| 3 | Upstash Redis distributed rate limiting (ch. 6.5) | In-process sliding-window limiter with the same `allow()` interface | No Redis service. Swap `src/lib/security/ratelimit.ts` for the Upstash implementation; call sites unchanged. In-memory limits reset when the process restarts (dev only). |
| 4 | Cloudflare Access JWT in front of the admin host (ch. 6.4) | `assertCloudflareAccess()` is implemented with `jose` but no-ops when `CF_ACCESS_*` is unset; admin lives on the same host | No Cloudflare account here. Setting `ADMIN_HOST` + `CF_ACCESS_*` in `.env` re-enables the full behaviour including host-split 404s in `src/proxy.ts`. |
| 5 | Cloudflare Turnstile on the contact form (ch. 6.8), fail closed | Turnstile optional: with no keys the form runs on honeypot + rate limit + Zod; with keys it verifies and fails closed | No Turnstile site/secret pair available. `verifyTurnstile()` returns true only when unconfigured; configure keys to restore production behaviour. |
| 6 | Admin host split via `proxy.ts` (`ADMIN_HOST`) | Same-host `/admin`, still login-gated, `noindex`, `no-store` | Single-host preview. The host-split code path activates automatically once `ADMIN_HOST` is set. |
| 7 | Worker as a separate no-inbound-port process with croner (ch. 11.4) | `worker/index.ts` ships and runs identically, AND the admin console can trigger the same agent functions on demand | The preview runs one process. Production runs `pnpm worker` as its own container; admin "run now" buttons remain a convenience. |
| 8 | Content agent via Anthropic SDK (ch. 11.3) | Same contract (system prompt, `<supplier_data>` delimiting, JSON-only output, Zod validation, retry) against the sandbox's built-in LLM SDK | The sandbox provides a preconfigured LLM endpoint, not an Anthropic key. Swap the provider in `worker/content-agent.ts`. |
| 9 | Instagram: satori-rendered 1080x1350 branded JPEG, upload to R2, official Content Publishing API (ch. 12) | Planner + queue + approval UI fully implemented; publisher code present but inert without `IG_USER_ID`/`IG_TOKEN`; post preview uses the product image | No Meta app or token here. The publisher follows the documented container -> poll -> publish flow once configured. |
| 10 | Product images fetched via SSRF-hardened pipeline to R2 (ch. 7.4) | Locally generated branded WebP images (`scripts/generate-images.mjs`) under `/media/products/...`; the safe-fetch module ships anyway | No supplier permission for real photography in a demo; generated art is original and rights-clean (`imageRights=SUPPLIER_PERMITTED` marks demo intent). |
| 11 | Synthetic data marked `isDemo=true`, hidden from the live site (ch. 15.1) | Seeded with `isDemo=true`, then flipped to false so the preview shows a full catalogue (staging semantics) | The DTO's `LIVE` filter and the trending engine both respect the flag; a real local dev keeps it true. |
| 12 | Admin TOTP mandatory (ch. 6.2, 6.6) | Full TOTP implemented (enrolment, replay protection, lockout); demo owner starts without a factor enrolled so reviewers can log in | Enrol on the Security screen; from that moment codes are mandatory. Production seeds admins via the blueprint's `scripts/create-admin.ts` with TOTP enforced. |
| 13 | Separate media host `media.trendn.in` + CSP img-src allowlist | Same-origin `/media/...` path | Single-host preview; set `MEDIA_URL` and adjust the CSP `img-src` in `proxy.ts` for production. |
| 14 | Deploy behind Cloudflare with WAF, rate rules, AOP (ch. 15.2) | Not applicable in the sandbox; see SECURITY.md checklist | Perform the ch. 15.2 checklist during production deployment. |

Everything else follows the blueprint: the Decision Panel product page, the
trending formula (including cold-start honesty), quality gates (identical for
humans and agents), the tracked `/go` redirect with re-validation, audit log,
session model, automation modes + kill switch, price freshness rules, the full
legal page set with visible placeholders, sitemap/robots/JSON-LD.
