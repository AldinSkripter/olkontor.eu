#!/usr/bin/env bash
# ──────────────────────────────────────────────────────────────────────────────
# Öl-Kontor – Update nach einem Git-Pull (Plesk „Git“ → Zusätzliche Bereitstellungsaktionen:
#   bash deploy/update.sh
# oder manuell im Projektordner). Läuft als Domain-Benutzer oder root.
#
# Ablauf: DB-Sicherung → npm ci → Migrationen → Stammdaten → Build → Neustart.
# Schlägt der Build fehl, bleibt die laufende Version unverändert (Rollback des Build-Ordners).
# ──────────────────────────────────────────────────────────────────────────────
set -Eeuo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
APP_DIR="$(pwd)"
log() { echo "[update] $*"; }
trap 'echo "[update] FEHLER in Zeile $LINENO – laufende Version bleibt aktiv." >&2' ERR

[ -f .env ] || { echo "[update] .env fehlt – zuerst deploy/install.sh ausführen." >&2; exit 1; }
set -a; . ./.env; set +a
# WICHTIG: NODE_ENV=production aus der .env würde `npm ci` die Entwicklungspakete (tsx, prisma, typescript, tailwind) überspringen lassen,
# die für Migration, Seed und Build nötig sind. Next.js setzt für den Build selbst production.
unset NODE_ENV
export CI=1
export NEXT_TELEMETRY_DISABLED=1
export npm_config_cache="${APP_DIR}/.npm-cache"

# 1. Sicherung der Datenbank (best effort)
if command -v pg_dump >/dev/null 2>&1 && [ -n "${BACKUP_DIR:-}" ]; then
  mkdir -p "$BACKUP_DIR" && pg_dump "${DATABASE_URL%%\?*}" 2>/dev/null | gzip > "$BACKUP_DIR/pre-update-$(date +%Y%m%d-%H%M%S).sql.gz" \
    && log "Datenbank gesichert" || log "Hinweis: Datenbank-Sicherung übersprungen"
fi

# 2. Abhängigkeiten
log "npm ci …"
npm ci --include=dev --no-audit --no-fund

# 3. Migrationen und Stammdaten (nur Neues, vorhandene Daten bleiben)
log "Migrationen …"
npm run --silent db:migrate
npm run --silent db:seed

# 4. Build mit Rollback-Möglichkeit
[ -d .next ] && { rm -rf .next.prev; cp -a .next .next.prev; }
log "Produktions-Build mit Webpack …"
if ! npm run build; then
  echo "[update] Build fehlgeschlagen – stelle vorherigen Stand wieder her." >&2
  [ -d .next.prev ] && { rm -rf .next; mv .next.prev .next; }
  exit 1
fi
rm -rf .next.prev

# 5. Neustart
log "Neustart …"
if [ "$(id -u)" -eq 0 ]; then systemctl restart oelkontor
else sudo -n systemctl restart oelkontor || { echo "[update] Neustart nicht erlaubt – bitte als root: systemctl restart oelkontor" >&2; exit 1; }
fi
for _ in $(seq 1 30); do curl -fsS "http://127.0.0.1:${PORT:-3100}/api/health" >/dev/null 2>&1 && { log "Fertig – Anwendung läuft."; exit 0; }; sleep 2; done
echo "[update] Anwendung antwortet nicht – journalctl -u oelkontor -n 50" >&2
exit 1
