#!/usr/bin/env bash
# ──────────────────────────────────────────────────────────────────────────────
# Öl-Kontor – vollautomatische Installation auf Ubuntu-VPS (mit oder ohne Plesk)
#
# Aufruf (als root, im Projektordner, den das Plesk-Git-Add-on angelegt hat):
#   bash deploy/install.sh
# Optional:
#   bash deploy/install.sh --domain=beispiel.de --port=3100 --admin-email=name@beispiel.de
#
# Das Skript ist wiederholbar (idempotent): Es kann erneut ausgeführt werden und überschreibt
# weder .env noch Datenbank noch Medien.
# ──────────────────────────────────────────────────────────────────────────────
set -Eeuo pipefail

# ───── Darstellung ─────
if [ -t 1 ]; then B=$'\033[1m'; G=$'\033[38;5;178m'; R=$'\033[31m'; N=$'\033[0m'; else B=''; G=''; R=''; N=''; fi
step() { echo; echo "${B}${G}▶ $*${N}"; }
ok()   { echo "  ✔ $*"; }
warn() { echo "  ${G}! $*${N}"; }
die()  { echo; echo "${B}${R}✘ FEHLER: $*${N}" >&2; exit 1; }
trap 'die "Abbruch in Zeile $LINENO (Befehl: $BASH_COMMAND). Ausgabe oben prüfen; das Skript kann nach der Korrektur erneut gestartet werden."' ERR

# ───── Parameter ─────
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
DOMAIN=""; PORT="3100"; ADMIN_EMAIL="melisazukic_96@hotmail.com"; ADMIN_NAME="Melisa Zukic"; ADMIN_PASSWORD="${ADMIN_PASSWORD:-}"
DB_NAME="oelkontor"; DB_USER="oelkontor"; NODE_MAJOR="22"
for arg in "$@"; do
  case "$arg" in
    --domain=*) DOMAIN="${arg#*=}" ;;
    --port=*) PORT="${arg#*=}" ;;
    --admin-email=*) ADMIN_EMAIL="${arg#*=}" ;;
    --admin-name=*) ADMIN_NAME="${arg#*=}" ;;
    --db-name=*) DB_NAME="${arg#*=}" ;;
    --db-user=*) DB_USER="${arg#*=}" ;;
    -h|--help) sed -n '2,13p' "${BASH_SOURCE[0]}"; exit 0 ;;
    *) die "Unbekannte Option: $arg" ;;
  esac
done

[ "$(id -u)" -eq 0 ] || die "Bitte als root ausführen (z. B. 'sudo -i' und dann erneut starten)."
[ -f "$APP_DIR/package.json" ] || die "package.json nicht gefunden in $APP_DIR – Skript muss im Projektordner (deploy/install.sh) liegen."
grep -q '"name": "oel-kontor"' "$APP_DIR/package.json" || die "$APP_DIR ist nicht das Öl-Kontor-Projekt."

# Domain aus dem Plesk-Pfad ableiten: /var/www/vhosts/<domain>/…  (funktioniert auch bei Umlaut-Domains wie ölkontor.eu)
if [ -z "$DOMAIN" ] && [[ "$APP_DIR" =~ ^/var/www/vhosts/([^/]+)/ ]]; then DOMAIN="${BASH_REMATCH[1]}"; fi
HAS_PLESK=0; command -v plesk >/dev/null 2>&1 && HAS_PLESK=1
# Unicode- und Punycode-Schreibweise bestimmen (SITE_URL und Zertifikat brauchen teils die eine, Plesk teils die andere)
DOMAIN_UNI="$DOMAIN"; DOMAIN_ASCII="$DOMAIN"
if [ -n "$DOMAIN" ] && command -v python3 >/dev/null 2>&1; then
  DOMAIN_UNI="$(python3 -c 'import sys;print(sys.argv[1].encode("ascii").decode("idna"))' "$DOMAIN" 2>/dev/null || echo "$DOMAIN")"
  DOMAIN_ASCII="$(python3 -c 'import sys;print(sys.argv[1].encode("idna").decode("ascii"))' "$DOMAIN_UNI" 2>/dev/null || echo "$DOMAIN")"
fi
PLESK_DOMAIN=""
if [ "$HAS_PLESK" -eq 1 ] && [ -n "$DOMAIN" ]; then
  for cand in "$DOMAIN" "$DOMAIN_UNI" "$DOMAIN_ASCII"; do
    if plesk bin site --info "$cand" >/dev/null 2>&1; then PLESK_DOMAIN="$cand"; break; fi
  done
fi
[ -n "$DOMAIN" ] || warn "Keine Domain erkannt (--domain=beispiel.de angeben, falls Plesk genutzt wird). SITE_URL kann später im Admin gesetzt werden."

echo "${B}Öl-Kontor – Installation${N}"
echo "  Projektordner : $APP_DIR"
echo "  Domain        : ${DOMAIN_UNI:-(keine)}${DOMAIN_ASCII:+  [$DOMAIN_ASCII]}${PLESK_DOMAIN:+  (in Plesk: $PLESK_DOMAIN)}"
echo "  Interner Port : $PORT"
echo "  Plesk         : $([ $HAS_PLESK -eq 1 ] && echo erkannt || echo 'nicht erkannt')"

# ───── Systembenutzer, unter dem die Anwendung läuft ─────
APP_USER="$(stat -c '%U' "$APP_DIR")"
if [ "$APP_USER" = "root" ]; then
  id oelkontor >/dev/null 2>&1 || useradd --system --create-home --home-dir /var/lib/oelkontor --shell /usr/sbin/nologin oelkontor
  APP_USER="oelkontor"
  chown -R "$APP_USER":"$APP_USER" "$APP_DIR"
fi
APP_GROUP="$(id -gn "$APP_USER")"
ok "Anwendung läuft als Benutzer: $APP_USER"
as_app() { runuser -u "$APP_USER" -- env HOME="$APP_DIR/.home" PATH="$APP_PATH" npm_config_cache="$APP_DIR/.npm-cache" NEXT_TELEMETRY_DISABLED=1 "$@"; }
mkdir -p "$APP_DIR/.home" "$APP_DIR/.npm-cache"; chown -R "$APP_USER":"$APP_GROUP" "$APP_DIR/.home" "$APP_DIR/.npm-cache"

# ───── 1. Systempakete & Swap ─────
step "1/9  Systempakete"
export DEBIAN_FRONTEND=noninteractive NEEDRESTART_MODE=a NEEDRESTART_SUSPEND=1
apt-get update -y >/dev/null
apt-get install -y curl ca-certificates gnupg openssl git build-essential postgresql postgresql-contrib >/dev/null
ok "Basispakete und PostgreSQL vorhanden"
MEM_MB="$(awk '/MemTotal/ {print int($2/1024)}' /proc/meminfo)"
SWAP_MB="$(awk '/SwapTotal/ {print int($2/1024)}' /proc/meminfo)"
if [ "$MEM_MB" -lt 3000 ] && [ "$SWAP_MB" -lt 1500 ] && [ ! -f /swapfile ]; then
  warn "Wenig Arbeitsspeicher (${MEM_MB} MB) – lege 2 GB Swap an, damit der Build nicht abbricht"
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

# ───── 2. Node.js ─────
step "2/9  Node.js"
# Der Dienst läuft als eigener Benutzer ($APP_USER). Ein Node aus /root/.nvm o. ä. ist für ihn NICHT ausführbar –
# deshalb wird nur ein systemweit nutzbares Node (Version >= 20.9, mit npm) akzeptiert, sonst Node ${NODE_MAJOR} per apt installiert.
node_ok() { # $1 = Pfad zu node
  local n="$1" d v maj min
  [ -x "$n" ] || return 1
  d="$(dirname "$n")"
  runuser -u "$APP_USER" -- "$n" -v >/dev/null 2>&1 || return 1
  runuser -u "$APP_USER" -- env PATH="$d:/usr/bin:/bin" "$d/npm" -v >/dev/null 2>&1 || return 1
  v="$(runuser -u "$APP_USER" -- "$n" -v | sed 's/^v//')"; maj="${v%%.*}"; min="$(echo "$v" | cut -d. -f2)"
  [ "$maj" -gt 20 ] || { [ "$maj" -eq 20 ] && [ "$min" -ge 9 ]; }
}
NODE_BIN=""
for cand in /usr/bin/node /usr/local/bin/node /opt/plesk/node/22/bin/node /opt/plesk/node/20/bin/node; do
  if node_ok "$cand"; then NODE_BIN="$cand"; break; fi
done
if [ -z "$NODE_BIN" ]; then
  warn "Kein für den Benutzer '$APP_USER' nutzbares Node.js gefunden (z. B. nur nvm unter /root) – installiere Node ${NODE_MAJOR} systemweit"
  curl -fsSL "https://deb.nodesource.com/setup_${NODE_MAJOR}.x" | bash - >/dev/null
  apt-get install -y nodejs >/dev/null
  node_ok /usr/bin/node || die "Node.js konnte nicht systemweit installiert werden."
  NODE_BIN="/usr/bin/node"
fi
NODE_DIR="$(dirname "$NODE_BIN")"
# Eigener, sauberer PATH für alle Befehle des Anwendungsbenutzers (nicht der PATH von root mit nvm)
APP_PATH="$NODE_DIR:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
ok "Node.js $("$NODE_BIN" -v) ($NODE_BIN), npm $(PATH="$APP_PATH" "$NODE_DIR/npm" -v)"

# ───── 3. Datenbank & .env ─────
step "3/9  Datenbank und Konfiguration (.env)"
ENV_FILE="$APP_DIR/.env"
rand() { openssl rand -base64 48 | tr -d '/+=\n' | cut -c1-"$1"; }
if [ -f "$ENV_FILE" ] && grep -q '^DATABASE_URL=' "$ENV_FILE"; then
  ok ".env existiert bereits – bleibt unverändert"
  PORT="$(grep -E '^PORT=' "$ENV_FILE" | tail -1 | cut -d= -f2 | tr -d '"' || echo "$PORT")"; PORT="${PORT:-3100}"
else
  DB_PASS="$(rand 28)"
  if sudo -u postgres psql -tAc "SELECT 1 FROM pg_roles WHERE rolname='${DB_USER}'" | grep -q 1; then
    sudo -u postgres psql -v ON_ERROR_STOP=1 -c "ALTER ROLE \"${DB_USER}\" WITH LOGIN PASSWORD '${DB_PASS}'" >/dev/null
  else
    sudo -u postgres psql -v ON_ERROR_STOP=1 -c "CREATE ROLE \"${DB_USER}\" WITH LOGIN PASSWORD '${DB_PASS}'" >/dev/null
  fi
  if ! sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='${DB_NAME}'" | grep -q 1; then
    sudo -u postgres psql -v ON_ERROR_STOP=1 -c "CREATE DATABASE \"${DB_NAME}\" OWNER \"${DB_USER}\" TEMPLATE template0 ENCODING 'UTF8'" >/dev/null
  fi
  ok "PostgreSQL-Datenbank '${DB_NAME}' (UTF8) und Benutzer '${DB_USER}' bereit"
  SITE_URL=""; [ -n "$DOMAIN" ] && SITE_URL="https://${DOMAIN_ASCII}"
  mkdir -p /var/backups/oelkontor "$APP_DIR/storage/media"
  umask 077
  cat > "$ENV_FILE" <<EOF
# Öl-Kontor – automatisch erzeugt von deploy/install.sh am $(date -Is)
DATABASE_URL="postgresql://${DB_USER}:${DB_PASS}@127.0.0.1:5432/${DB_NAME}?schema=public"
APP_SECRET="$(rand 64)"
SITE_URL="${SITE_URL}"
MEDIA_DIR="${APP_DIR}/storage/media"
BACKUP_DIR="/var/backups/oelkontor"
CRON_TOKEN="$(rand 40)"
TRUST_PROXY="true"
NODE_ENV="production"
PORT="${PORT}"
HOSTNAME_BIND="127.0.0.1"
EOF
  umask 022
  ok ".env mit zufälligen Schlüsseln erzeugt (Rechte 600)"
fi
chown "$APP_USER":"$APP_GROUP" "$ENV_FILE"; chmod 600 "$ENV_FILE"
mkdir -p /var/backups/oelkontor "$APP_DIR/storage/media"
chown -R "$APP_USER":"$APP_GROUP" /var/backups/oelkontor "$APP_DIR/storage"
chmod 700 /var/backups/oelkontor

# ───── 4. Abhängigkeiten, Migrationen, Build ─────
step "4/9  Abhängigkeiten installieren (npm ci) – dauert einige Minuten"
cd "$APP_DIR"
as_app npm ci --include=dev --no-audit --no-fund
ok "Abhängigkeiten installiert"

step "5/9  Datenbank-Migrationen und Stammdaten"
as_app npx prisma migrate deploy
as_app npm run --silent db:seed
ok "Schema migriert, Standard-Stammdaten vorhanden"

step "6/9  Produktions-Build – dauert einige Minuten"
as_app npm run build
ok "Build erfolgreich"
touch "$APP_DIR/.last-deploy"; chown "$APP_USER":"$APP_GROUP" "$APP_DIR/.last-deploy"

# ───── 5. Administrator ─────
step "7/9  Administrator"
USERS="$(sudo -u postgres psql -d "$DB_NAME" -tAc 'SELECT count(*) FROM "User"' 2>/dev/null || echo 0)"
CRED_FILE="/root/oelkontor-zugang.txt"
if [ "${USERS:-0}" -eq 0 ]; then
  [ -n "$ADMIN_PASSWORD" ] || ADMIN_PASSWORD="$(rand 18)-Ak7!"
  ADMIN_PASSWORD="$ADMIN_PASSWORD" as_app npx tsx scripts/create-admin.ts --email="$ADMIN_EMAIL" --name="$ADMIN_NAME" --role=ADMIN >/dev/null
  umask 077
  {
    echo "Öl-Kontor – Administrator-Zugang (erzeugt $(date -Is))"
    echo "Adresse : https://${DOMAIN_UNI:-<Ihre-Domain>}/admin"
    echo "E-Mail  : $ADMIN_EMAIL"
    echo "Passwort: $ADMIN_PASSWORD"
    echo "Bitte nach der ersten Anmeldung das Passwort ändern, 2FA aktivieren und diese Datei löschen."
  } > "$CRED_FILE"
  umask 022
  ok "Administrator $ADMIN_EMAIL angelegt (Zugangsdaten: $CRED_FILE)"
  NEW_ADMIN=1
else
  ok "Es existiert bereits ein Administrator – nichts geändert"
  NEW_ADMIN=0
fi

# ───── 6. Dienst (systemd) ─────
step "8/9  Dienst einrichten und starten"
cat > /etc/systemd/system/oelkontor.service <<EOF
[Unit]
Description=Öl-Kontor (Next.js)
After=network.target postgresql.service
Wants=postgresql.service

[Service]
Type=simple
User=${APP_USER}
Group=${APP_GROUP}
WorkingDirectory=${APP_DIR}
EnvironmentFile=${ENV_FILE}
ExecStart=${NODE_BIN} server.js
Restart=on-failure
RestartSec=5
KillSignal=SIGTERM
TimeoutStopSec=20
LimitNOFILE=65535
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=full
ProtectKernelTunables=true
ProtectControlGroups=true
RestrictSUIDSGID=true

[Install]
WantedBy=multi-user.target
EOF
# Darf der Domain-Benutzer den Dienst neu starten? (für Plesk-Git „Zusätzliche Bereitstellungsaktionen“)
cat > /etc/sudoers.d/oelkontor <<EOF
${APP_USER} ALL=(root) NOPASSWD: /usr/bin/systemctl restart oelkontor, /usr/bin/systemctl restart oelkontor.service, /bin/systemctl restart oelkontor
EOF
chmod 440 /etc/sudoers.d/oelkontor
visudo -cf /etc/sudoers.d/oelkontor >/dev/null || { rm -f /etc/sudoers.d/oelkontor; warn "sudoers-Eintrag verworfen (Syntaxfehler)"; }
systemctl daemon-reload
systemctl enable oelkontor >/dev/null 2>&1
systemctl restart oelkontor

ok "Warte auf Start der Anwendung …"
up=0
for _ in $(seq 1 40); do
  if curl -fsS "http://127.0.0.1:${PORT}/api/health" >/dev/null 2>&1; then up=1; break; fi
  sleep 2
done
[ "$up" -eq 1 ] || { journalctl -u oelkontor -n 40 --no-pager || true; die "Die Anwendung startet nicht (siehe Log oben)."; }
ok "Anwendung läuft: $(curl -fsS "http://127.0.0.1:${PORT}/api/health")"

# Zeitgesteuerte Aufgaben: tägliches Backup und Datenschutz-Bereinigung
CRON_TOKEN="$(grep -E '^CRON_TOKEN=' "$ENV_FILE" | cut -d= -f2 | tr -d '"')"
cat > /etc/cron.d/oelkontor <<EOF
# Öl-Kontor – automatisch erzeugt von deploy/install.sh
SHELL=/bin/bash
PATH=$(dirname "$NODE_BIN"):/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
15 3 * * * ${APP_USER} cd ${APP_DIR} && npm run --silent backup -- --keep=14 >> /var/log/oelkontor-backup.log 2>&1
40 3 * * * root curl -fsS -X POST -H "Authorization: Bearer ${CRON_TOKEN}" http://127.0.0.1:${PORT}/api/cron/cleanup >> /var/log/oelkontor-cleanup.log 2>&1
EOF
cat >> /etc/cron.d/oelkontor <<EOF
# Automatische Updates: erkennt neue Dateien nach „Pull“ im Plesk-Git und baut/startet neu (ohne Plesk-Einstellung)
*/2 * * * * root /bin/bash ${APP_DIR}/deploy/auto-update.sh >> /var/log/oelkontor-update.log 2>&1
EOF
cat > /etc/logrotate.d/oelkontor <<EOF
/var/log/oelkontor-*.log {
  weekly
  rotate 8
  compress
  missingok
  notifempty
}
EOF
chmod 644 /etc/cron.d/oelkontor
ok "Cronjobs: Backup 03:15 Uhr (14 Sätze), Datenschutz-Bereinigung 03:40 Uhr, automatisches Update alle 2 Minuten nach einem Git-Pull"

# ───── 7. Webserver (Plesk/nginx) und SSL ─────
# Plesk-Webserverkonfiguration neu erzeugen: Plesk akzeptiert je nach Version nur eine der Schreibweisen (Unicode/Punycode)
plesk_reconfigure() {
  local c
  for c in "$PLESK_DOMAIN" "$DOMAIN_UNI" "$DOMAIN_ASCII" "$DOMAIN"; do
    [ -n "$c" ] || continue
    plesk sbin httpdmng --reconfigure-domain "$c" >/dev/null 2>&1 && return 0
    /usr/local/psa/admin/sbin/httpdmng --reconfigure-domain "$c" >/dev/null 2>&1 && return 0
    /usr/local/psa/admin/bin/httpdmng --reconfigure-domain "$c" >/dev/null 2>&1 && return 0
  done
  plesk repair web -y >/dev/null 2>&1 && return 0
  return 1
}
step "9/9  Webserver-Anbindung"
# Plesk-Betrieb: nginx (Proxy-Modus) → Apache → Anwendung. Die Weiterleitung auf die Anwendung wird als Apache-Direktive gesetzt
# (vhost.conf für HTTP, vhost_ssl.conf für HTTPS). Ein eigener nginx-"location /"-Block würde mit Plesk kollidieren (duplicate location).
NGINX_EXAMPLE='location / {
    proxy_pass http://127.0.0.1:__PORT__;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_read_timeout 90s;
    client_max_body_size 12m;
}'
write_apache_conf() { # $1 = 1: HTTP→HTTPS-Weiterleitung einschalten
  local redirect="$1"
  {
    echo "# Öl-Kontor – automatisch erzeugt von deploy/install.sh"
    if [ "$redirect" = "1" ]; then
      echo 'RewriteEngine On'
      echo 'RewriteCond %{REQUEST_URI} !^/\.well-known/acme-challenge/'
      echo 'RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [R=301,L]'
    fi
    echo 'ProxyPreserveHost On'
    echo 'ProxyPass /.well-known/acme-challenge !'
    echo "ProxyPass / http://127.0.0.1:${PORT}/ retry=0 timeout=90"
    echo "ProxyPassReverse / http://127.0.0.1:${PORT}/"
    echo 'RequestHeader set X-Forwarded-Proto "http"'
  } > "$CONF_DIR/vhost.conf"
  {
    echo "# Öl-Kontor – automatisch erzeugt von deploy/install.sh"
    echo 'ProxyPreserveHost On'
    echo 'ProxyPass /.well-known/acme-challenge !'
    echo "ProxyPass / http://127.0.0.1:${PORT}/ retry=0 timeout=90"
    echo "ProxyPassReverse / http://127.0.0.1:${PORT}/"
    echo 'RequestHeader set X-Forwarded-Proto "https"'
  } > "$CONF_DIR/vhost_ssl.conf"
}
SSL_NOTE=""
if [ -n "$PLESK_DOMAIN" ]; then
  CONF_DIR=""
  for cand in "$DOMAIN" "$DOMAIN_UNI" "$DOMAIN_ASCII" "$PLESK_DOMAIN"; do
    [ -d "/var/www/vhosts/system/$cand/conf" ] && { CONF_DIR="/var/www/vhosts/system/$cand/conf"; break; }
  done
  [ -n "$CONF_DIR" ] || CONF_DIR="/var/www/vhosts/system/${DOMAIN}/conf"
  mkdir -p "$CONF_DIR"
  # Reste früherer Versuche entfernen (nginx-Block würde "duplicate location" verursachen)
  if [ -f "$CONF_DIR/vhost_nginx.conf" ] && grep -q "proxy_pass http://127.0.0.1" "$CONF_DIR/vhost_nginx.conf"; then rm -f "$CONF_DIR/vhost_nginx.conf"; fi
  # Plesk-Platzhalterseite stört nicht mehr (ProxyPass hat Vorrang), wird aber beiseite gelegt
  if [ -f "$APP_DIR/index.html" ] && grep -qi "plesk" "$APP_DIR/index.html"; then mv "$APP_DIR/index.html" "$APP_DIR/index.html.plesk-default"; fi
  write_apache_conf 0
  plesk_reconfigure || warn "Plesk-Webserver-Konfiguration konnte nicht neu erzeugt werden (Befehl: plesk repair web -y)"
  nginx -t >/dev/null 2>&1 && systemctl reload nginx
  ok "Plesk leitet ${DOMAIN_UNI:-$DOMAIN} an die Anwendung weiter"

  # Let's Encrypt (nur wenn die Domain bereits auf diesen Server zeigt)
  if plesk bin extension --list 2>/dev/null | grep -qi letsencrypt; then
    if plesk bin extension --exec letsencrypt cli.php -d "$PLESK_DOMAIN" -d "www.$PLESK_DOMAIN" -m "$ADMIN_EMAIL" >/dev/null 2>&1 \
       || plesk bin extension --exec letsencrypt cli.php -d "$PLESK_DOMAIN" -m "$ADMIN_EMAIL" >/dev/null 2>&1; then
      ok "SSL-Zertifikat (Let's Encrypt) ausgestellt – HTTP wird auf HTTPS umgeleitet"
      write_apache_conf 1
      plesk_reconfigure || true
      nginx -t >/dev/null 2>&1 && systemctl reload nginx
    else
      SSL_NOTE="Zertifikat konnte noch nicht ausgestellt werden (DNS zeigt evtl. noch nicht auf diesen Server). In Plesk: Domain → SSL/TLS-Zertifikate → „Let's Encrypt“ ausführen, danach das Skript erneut starten (stellt die HTTP→HTTPS-Weiterleitung ein)."
      warn "$SSL_NOTE"
    fi
  else
    SSL_NOTE="Let's-Encrypt-Erweiterung nicht gefunden: In Plesk ein SSL-Zertifikat für die Domain aktivieren und HTTP→HTTPS-Weiterleitung einschalten."
    warn "$SSL_NOTE"
  fi
else
  warn "Plesk-Domain nicht gefunden bzw. kein Plesk: Reverse-Proxy bitte manuell einrichten."
  echo "  Beispiel (nginx, im server-Block):"; printf '%s\n' "${NGINX_EXAMPLE//__PORT__/$PORT}" | sed 's/^/    /'
  SSL_NOTE="Reverse-Proxy auf 127.0.0.1:${PORT} manuell einrichten (siehe oben) und SSL aktivieren."
fi

# ───── Abschluss ─────
echo
echo "${B}${G}════════════════════════════════════════════════════════════${N}"
echo "${B}  Installation abgeschlossen${N}"
echo "${B}${G}════════════════════════════════════════════════════════════${N}"
echo "  Website : https://${DOMAIN_UNI:-<Ihre-Domain>}"
echo "  Admin   : https://${DOMAIN_UNI:-<Ihre-Domain>}/admin"
if [ "${NEW_ADMIN:-0}" -eq 1 ]; then
  echo "  Login   : $ADMIN_EMAIL"
  echo "  Passwort: ${B}$ADMIN_PASSWORD${N}   (gespeichert in $CRED_FILE)"
fi
echo
echo "  Nächste Schritte im Admin:"
echo "   1. Anmelden, Passwort ändern und 2FA aktivieren (Sicherheit)"
echo "   2. Einstellungen → E-Mail (SMTP): Zugangsdaten eintragen und testen"
echo "   3. Einstellungen → Rechtliches: Hosting-Anbieter, ggf. Registernummer ergänzen"
echo "   4. Einrichtung: Checkliste abarbeiten (Einsatzgebiete bestätigen, Fotos hochladen)"
[ -n "$SSL_NOTE" ] && echo "   ! $SSL_NOTE"
echo
echo "  Betrieb:  systemctl status oelkontor   |   journalctl -u oelkontor -f"
echo "  Updates:  automatisch – nach „Pull / Deploy“ in Plesk-Git baut sich die Website innerhalb weniger Minuten selbst neu"
echo "            (Protokoll: tail -f /var/log/oelkontor-update.log; manuell: bash ${APP_DIR}/deploy/update.sh)"
echo
