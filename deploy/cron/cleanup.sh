#!/bin/bash
# Tägliche Datenschutz-Bereinigung (Löschfristen laut Einstellungen → Datenschutz & Aufbewahrung).
# Benötigt CRON_TOKEN in der .env der Anwendung. Zuerst mit DRY_RUN=1 testen (verändert nichts).
# Aufruf: CRON_TOKEN=… SITE=https://beispiel.de /bin/bash cleanup.sh
set -euo pipefail

SITE="${SITE:?SITE (https://beispiel.de) setzen}"
TOKEN="${CRON_TOKEN:?CRON_TOKEN setzen}"
QUERY=""
[ "${DRY_RUN:-0}" = "1" ] && QUERY="?dryRun=1"

curl -fsS -X POST -H "Authorization: Bearer ${TOKEN}" "${SITE}/api/cron/cleanup${QUERY}"
echo
