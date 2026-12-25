# trendn.in - sandbox reference implementation

A working implementation of the *trendn.in Engineering Blueprint v1.0 (Dec 2026)*:
a secure, SEO-first, auto-operated trending-products affiliate store.

Next.js 16 (App Router, `proxy.ts`) · React 19 · TypeScript strict ·
Prisma 7 + driver adapter · Zod 4 · Tailwind CSS 4.

## Run it

The database is **Neon Postgres** (Lakebase). App traffic uses the pooled
connection string; schema pushes use the direct one (no `-pooler`).

```bash
pnpm install
NEON_DATABASE_URL='<pooled postgres url>' ./scripts/ensure-env.sh  # writes .env
pnpm db:push      # create the schema on Neon (DATABASE_URL_OWNER = direct url)
node scripts/migrate-sqlite-to-neon.mjs   # one-time: legacy SQLite data -> Neon
pnpm dev          # http://localhost:3000
```

`.env` needs: `DATABASE_URL_ADMIN` / `DATABASE_URL_PUBLIC` (pooled),
`DATABASE_URL_OWNER` (direct, migrations only), `ALLOWED_OUTBOUND_HOSTS`,
`ENCRYPTION_KEY` (32-byte base64), `IP_HASH_SECRET` (32+ chars) —
`scripts/ensure-env.sh` generates the secrets.

Admin console: `/admin`. Production owner is `master@trendn.in`; the seed
also creates a demo owner (`admin@trendn.in`, see `scripts/seed.ts`) —
disable it before going live.

Tests: `pnpm test` (gates + crypto). Worker (production): `pnpm worker`.

## What is implemented (blueprint chapter map)

- ch. 4 validated environment, security headers, strict TS
- ch. 5 data model (Neon Postgres, see ADAPTATIONS.md)
- ch. 6 crypto helpers, Argon2id, TOTP, hashed sessions, `requireAdmin()`
  DAL, in-process rate limiting, nonce CSP in `src/proxy.ts`, contact form
  (honeypot + rate limit + optional Turnstile)
- ch. 7 CSV adapter, idempotent import, SSRF-hardened image fetcher
- ch. 8 DTO queries with TTL memo, trending engine, tracked `/go` redirect
- ch. 9 design system (Emerald / White / Tangerine), Decision Panel product
  page, home page, sticky mobile CTA
- ch. 10 JSON-LD helpers, sitemap, robots, on-page template
- ch. 11 automation modes + kill switch, quality gates, content agent,
  retention, admin screens (dashboard, review queue, products, social,
  settings, audit, security)
- ch. 12 social planner/publisher (publisher inert without real credentials)
- ch. 13 all legal pages as reviewable drafts with visible placeholders
- ch. 14 vitest tests (gates, crypto), CI-ready scripts

## Read these before production

- `ADAPTATIONS.md` - every deviation from the blueprint and why
- `OPEN_QUESTIONS.md` - what the owner must answer before launch
- `SECURITY.md` - incident response runbook

Legal texts are engineering drafts - have an Indian lawyer review every page
before launch. Nothing here guarantees income, ranking or approval.
