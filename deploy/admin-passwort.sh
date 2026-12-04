#!/usr/bin/env bash
# Öl-Kontor – Admin-Passwort neu setzen und anzeigen (als root im Server ausführen):
#   bash deploy/admin-passwort.sh [E-Mail-Adresse]
set -Eeuo pipefail
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$APP_DIR"
[ -f .env ] || { echo "Keine .env gefunden – wurde install.sh ausgeführt?" >&2; exit 1; }
APP_USER="$(stat -c '%U' package.json)"
NODE_BIN="$(for c in /usr/bin/node /usr/local/bin/node /opt/plesk/node/22/bin/node /opt/plesk/node/20/bin/node; do [ -x "$c" ] && runuser -u "$APP_USER" -- "$c" -v >/dev/null 2>&1 && { echo "$c"; break; }; done)"
[ -n "$NODE_BIN" ] || { echo "Kein für $APP_USER nutzbares Node.js gefunden." >&2; exit 1; }
PATH_APP="$(dirname "$NODE_BIN"):/usr/local/bin:/usr/bin:/bin"
if [ "$(id -u)" -eq 0 ]; then
  runuser -u "$APP_USER" -- env HOME="$APP_DIR/.home" PATH="$PATH_APP" npx tsx scripts/reset-admin-password.ts "$@"
else
  env PATH="$PATH_APP" npx tsx scripts/reset-admin-password.ts "$@"
fi
