#!/usr/bin/env bash
# ensure-env.sh — regenerate .env if the sandbox ever wipes it again.
# The validated env (src/lib/env.ts) needs: DATABASE_URL_ADMIN,
# DATABASE_URL_PUBLIC, ALLOWED_OUTBOUND_HOSTS, ENCRYPTION_KEY (32-byte b64),
# IP_HASH_SECRET (>=32 chars). TOTP secrets are the ONLY data bound to
# ENCRYPTION_KEY; both admins currently have totpSecretEnc = null, so a
# regenerated key is always safe (worst case: re-enroll TOTP in admin panel).
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -f .env ]; then
  echo ".env already present — nothing to do."
  exit 0
fi

if [ -f .env.backup-2026-12-24 ]; then
  cp .env.backup-2026-12-24 .env
  echo ".env restored from backup."
  exit 0
fi

echo "No .env and no backup — generating fresh secrets."
KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('base64'))")
IPH=$(node -e "console.log(require('crypto').randomBytes(24).toString('hex'))")
cat > .env <<EOF
NODE_ENV=development
SITE_URL=https://trendn.in
DATABASE_URL_ADMIN=file:/home/z/my-project/trendn/prisma/dev.db
DATABASE_URL_PUBLIC=file:/home/z/my-project/trendn/prisma/dev.db
ALLOWED_OUTBOUND_HOSTS=deodap.in
ENCRYPTION_KEY=$KEY
IP_HASH_SECRET=$IPH
EOF
echo ".env regenerated with fresh secrets."
