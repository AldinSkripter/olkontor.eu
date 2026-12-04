#!/usr/bin/env bash
# ──────────────────────────────────────────────────────────────────────────────
# Öl-Kontor – automatisches Update (wird von deploy/install.sh per Cronjob alle 2 Minuten gestartet).
#
# Erkennt, dass das Plesk-Git-Add-on neue Dateien in den Projektordner geschrieben hat, wartet bis der
# Pull abgeschlossen ist und startet dann deploy/update.sh (Sicherung, npm ci, Migration, Build, Neustart).
# Es muss nichts in Plesk (Git) zusätzlich eingerichtet werden.
# ──────────────────────────────────────────────────────────────────────────────
set -uo pipefail
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$APP_DIR" || exit 0

# Nie zwei Updates gleichzeitig
exec 9>/tmp/oelkontor-auto-update.lock
flock -n 9 || exit 0

[ -f .env ] || exit 0
if [ ! -f .last-deploy ]; then touch .last-deploy; exit 0; fi

# Verzeichnisse und Dateien, die selbst bei Build/Betrieb entstehen, lösen kein Update aus
PRUNE=( -path ./node_modules -o -path ./.next -o -path ./.next.prev -o -path ./.npm-cache -o -path ./.home -o -path ./storage -o -path ./backups -o -path ./.git -o -path ./src/generated )
SKIP=( ! -name '.env' ! -name '*.log' ! -name '.last-deploy' ! -name 'next-env.d.ts' ! -name '*.tsbuildinfo' )

CHANGED="$(find . \( "${PRUNE[@]}" \) -prune -o -type f -newer .last-deploy "${SKIP[@]}" -print -quit 2>/dev/null)"
[ -n "$CHANGED" ] || exit 0

# Pull noch in Arbeit? (in der letzten Minute wurden Dateien geschrieben) → beim nächsten Lauf erneut prüfen
RECENT="$(find . \( "${PRUNE[@]}" \) -prune -o -type f -mmin -1 "${SKIP[@]}" -print -quit 2>/dev/null)"
[ -z "$RECENT" ] || exit 0

START="$(date +%s)"
echo "[auto-update] $(date -Is) Änderungen erkannt (z. B. ${CHANGED#./}) – starte Update"
APP_USER="$(stat -c '%U' package.json)"
if [ "$(id -u)" -eq 0 ] && [ "$APP_USER" != "root" ]; then
  runuser -u "$APP_USER" -- env HOME="$APP_DIR/.home" PATH="$PATH" bash deploy/update.sh
else
  bash deploy/update.sh
fi
CODE=$?
# Zeitmarke auf den START setzen: Änderungen, die während des Builds eintreffen, lösen den nächsten Lauf aus.
# Auch bei Fehlschlag, damit ein defekter Stand nicht alle 2 Minuten erneut gebaut wird.
touch -d "@$START" .last-deploy
if [ "$CODE" -eq 0 ]; then echo "[auto-update] $(date -Is) Update erfolgreich"; else echo "[auto-update] $(date -Is) Update FEHLGESCHLAGEN (Code $CODE) – laufende Version bleibt aktiv" ; fi
exit 0
