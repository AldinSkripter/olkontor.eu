#!/bin/bash
# Tägliches Backup – für Plesk „Geplante Aufgaben“ (Shell-Befehl) oder /etc/cron.d.
# Aufruf: /bin/bash /pfad/zu/app/deploy/cron/backup.sh [Anzahl_Sätze]
# Anpassen: APP_DIR und NODE_BIN.
set -euo pipefail

APP_DIR="${APP_DIR:-/var/www/vhosts/beispiel.de/httpdocs}"
NODE_BIN="${NODE_BIN:-/opt/plesk/node/22/bin}"
KEEP="${1:-14}"

export PATH="$NODE_BIN:$PATH"
cd "$APP_DIR"
npm run --silent backup -- --keep="$KEEP"
