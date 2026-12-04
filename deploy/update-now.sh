#!/usr/bin/env bash
# Öl-Kontor – Update SOFORT ausführen (statt auf den automatischen Lauf zu warten). Als root im Server:
#   bash deploy/update-now.sh
set -Eeuo pipefail
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$APP_DIR"
APP_USER="$(stat -c '%U' package.json)"
NODE_BIN="$(for c in /usr/bin/node /usr/local/bin/node /opt/plesk/node/22/bin/node /opt/plesk/node/20/bin/node; do [ -x "$c" ] && runuser -u "$APP_USER" -- "$c" -v >/dev/null 2>&1 && { echo "$c"; break; }; done)"
[ -n "$NODE_BIN" ] || { echo "Kein für $APP_USER nutzbares Node.js gefunden." >&2; exit 1; }
PATH_APP="$(dirname "$NODE_BIN"):/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
START="$(date +%s)"
if [ "$(id -u)" -eq 0 ]; then
  runuser -u "$APP_USER" -- env HOME="$APP_DIR/.home" PATH="$PATH_APP" bash deploy/update.sh
else
  env PATH="$PATH_APP" bash deploy/update.sh
fi
touch -d "@$START" .last-deploy
echo "Fertig. Website neu gebaut und neu gestartet."
