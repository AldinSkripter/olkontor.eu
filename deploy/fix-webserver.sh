#!/usr/bin/env bash
# Öl-Kontor – Plesk-Webserveranbindung (Apache-Proxy) neu herstellen. Aufruf als root:
#   bash deploy/fix-webserver.sh
set -uo pipefail
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PORT="$(grep -E '^PORT=' "$APP_DIR/.env" 2>/dev/null | tail -1 | cut -d= -f2 | tr -d '"')"; PORT="${PORT:-3100}"
[[ "$APP_DIR" =~ ^/var/www/vhosts/([^/]+)/ ]] && D="${BASH_REMATCH[1]}" || { echo "Kein Plesk-Pfad erkannt."; exit 1; }
CONF_DIR="/var/www/vhosts/system/$D/conf"; mkdir -p "$CONF_DIR"
echo "Domain-Ordner: $D   Port: $PORT"
[ -f "$CONF_DIR/vhost_nginx.conf" ] && grep -q "proxy_pass http://127.0.0.1" "$CONF_DIR/vhost_nginx.conf" && rm -f "$CONF_DIR/vhost_nginx.conf" && echo "alten nginx-Block entfernt"
[ -f "$APP_DIR/index.html" ] && grep -qi "plesk" "$APP_DIR/index.html" && mv "$APP_DIR/index.html" "$APP_DIR/index.html.plesk-default" && echo "Plesk-Platzhalter beiseite gelegt"
for f in vhost.conf vhost_ssl.conf; do
  PROTO=http; [ "$f" = vhost_ssl.conf ] && PROTO=https
  {
    echo "# Öl-Kontor – deploy/fix-webserver.sh"
    echo 'ProxyPreserveHost On'
    echo 'ProxyPass /.well-known/acme-challenge !'
    echo "ProxyPass / http://127.0.0.1:${PORT}/ retry=0 timeout=90"
    echo "ProxyPassReverse / http://127.0.0.1:${PORT}/"
    echo "RequestHeader set X-Forwarded-Proto \"$PROTO\""
  } > "$CONF_DIR/$f"
  echo "geschrieben: $CONF_DIR/$f"
done
plesk sbin httpdmng --reconfigure-domain "$D" || plesk repair web -y
nginx -t && systemctl reload nginx
echo "== Test:"; curl -s "https://$D/api/health"; echo
