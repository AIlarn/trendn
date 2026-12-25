# SECURITY.md - incident response runbook (blueprint ch. 15.6)

## Reporting
security.txt lives at `/.well-known/security.txt` in production.
Prefer email with full details; do not report security issues publicly.

## Incident response runbook

| Step | Action |
|---|---|
| 1 Detect & triage | Confirm the alert. Decide severity: data exposure, site defacement, credential leak, service outage. |
| 2 Contain | Turn on the kill switch (admin Settings). Revoke all admin sessions. Block the attacker in Cloudflare. If admin compromise is suspected, disable the Access policy and rotate. |
| 3 Rotate secrets | In order: database passwords (both roles), ENCRYPTION_KEY (with re-encryption plan), IP_HASH_SECRET, Redis token, storage keys, LLM key, Meta token (revoke and re-authorise), Turnstile secret, CDN API tokens. |
| 4 Investigate | Review audit_logs, CDN logs, hosting logs, git history. Identify the entry point and time window. |
| 5 Eradicate & recover | Patch the cause, rebuild from a clean commit, restore data from backup if integrity is in doubt, re-enable services gradually. |
| 6 Notify | If personal data was affected, follow legal notification duties and inform affected people. Take legal advice quickly. |
| 7 Learn | Short post-mortem; add a test or control; update the threat model. |

## Controls already in place in this build
- No user accounts, no checkout, no uploads, no public JSON API.
- Admin: password (Argon2id) + TOTP (mandatory once enrolled), hashed opaque
  sessions (30 min idle / 12 h absolute), lockout, per-IP and per-account
  rate limits, generic errors, append-only audit log.
- Public surfaces: DTO-only reads, parameterised queries, Zod validation at
  boundaries, `/go` slug-only with hostname re-validation, honeypot + rate
  limits on contact, nonce CSP, no source maps, no framework header.
- Secrets: generated into `.env` (sandbox only), never logged or echoed;
  production expects a host secret manager.

## Sandbox disclosure
This repository is a single-process demo: rate limiting is in-process,
the DB is SQLite without role separation, and admin shares the public host.
Do NOT deploy it to production as-is; work through ADAPTATIONS.md first.
