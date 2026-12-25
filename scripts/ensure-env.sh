#!/usr/bin/env bash
# ensure-env.sh — regenerate .env if the sandbox ever wipes it again.
# The database is Neon Postgres. The connection strings come from
# NEON_DATABASE_URL (pooled, app traffic) and optionally
# NEON_DATABASE_URL_OWNER (direct, schema pushes) — or, verbatim, from the
# last known-good backup at .env.backup-neon (gitignored).
# TOTP secrets are the ONLY data bound to ENCRYPTION_KEY; both admins
# currently have totpSecretEnc = null, so a regenerated key is always safe
# (worst case: re-enroll TOTP in admin panel).
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -f .env ]; then
  echo ".env already present — nothing to do."
  exit 0
fi

if [ -f .env.backup-neon ]; then
  cp .env.backup-neon .env
  echo ".env restored from .env.backup-neon."
  exit 0
fi

if [ -z "${NEON_DATABASE_URL:-}" ]; then
  echo "No .env, no backup, and NEON_DATABASE_URL is unset."
  echo "Export NEON_DATABASE_URL (pooled connection string) and optionally"
  echo "NEON_DATABASE_URL_OWNER (direct), then re-run this script."
  exit 1
fi

OWNER="${NEON_DATABASE_URL_OWNER:-$NEON_DATABASE_URL}"
KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('base64'))")
IPH=$(node -e "console.log(require('crypto').randomBytes(24).toString('hex'))")
cat > .env <<EOF
NODE_ENV=development
SITE_URL=http://localhost:3000
DATABASE_URL_ADMIN=$NEON_DATABASE_URL
DATABASE_URL_PUBLIC=$NEON_DATABASE_URL
DATABASE_URL_OWNER=$OWNER
ALLOWED_OUTBOUND_HOSTS=deodap.in
ENCRYPTION_KEY=$KEY
IP_HASH_SECRET=$IPH
EOF
echo ".env regenerated (Neon URLs + fresh secrets)."
