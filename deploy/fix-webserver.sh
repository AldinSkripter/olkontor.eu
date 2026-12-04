#!/usr/bin/env bash
# Öl-Kontor – Plesk-nginx neu anbinden (zeigt alle Meldungen an). Aufruf als root:
#   bash deploy/fix-webserver.sh
set -uo pipefail
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PORT="$(grep -E '^PORT=' "$APP_DIR/.env" 2>/dev/null | tail -1 | cut -d= -f2 | tr -d '"')"; PORT="${PORT:-3100}"
[[ "$APP_DIR" =~ ^/var/www/vhosts/([^/]+)/ ]] && D="${BASH_REMATCH[1]}" || { echo "Kein Plesk-Pfad erkannt."; exit 1; }
echo "Domain-Ordner: $D   Port: $PORT"
# Plesk-Platzhalterseite wegräumen (sonst liefert nginx sie statt der Anwendung)
[ -f "$APP_DIR/index.html" ] && grep -qi "plesk" "$APP_DIR/index.html" && mv "$APP_DIR/index.html" "$APP_DIR/index.html.plesk-default" && echo "Plesk-Platzhalter index.html beiseite gelegt"
mkdir -p "/var/www/vhosts/system/$D/conf"
for CONF in /var/www/vhosts/system/*/conf; do
  case "$CONF" in *"/$D/conf") ;; *) continue ;; esac
  cat > "$CONF/vhost_nginx.conf" <<NGX
location ^~ / {
    proxy_pass http://127.0.0.1:${PORT};
    proxy_http_version 1.1;
    proxy_set_header Host \$host;
    proxy_set_header X-Real-IP \$remote_addr;
    proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto \$scheme;
    proxy_set_header X-Forwarded-Host \$host;
    proxy_read_timeout 90s;
    client_max_body_size 12m;
}
NGX
  echo "Konfiguration geschrieben: $CONF/vhost_nginx.conf"
done
echo "== Plesk: Webserver-Konfiguration neu erzeugen"
plesk sbin httpdmng --reconfigure-domain "$D" || /usr/local/psa/admin/sbin/httpdmng --reconfigure-domain "$D" || plesk repair web -y
echo "== nginx prüfen und neu laden"
nginx -t && systemctl reload nginx
echo "== In der aktiven nginx-Konfiguration vorhanden:"
nginx -T 2>/dev/null | grep -c "proxy_pass http://127.0.0.1:${PORT}" || true
echo "== Test (JSON mit status ok = Anwendung wird ausgeliefert):"
curl -s "https://$D/api/health"; echo
