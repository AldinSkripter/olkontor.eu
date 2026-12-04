# Installation per SSH (ohne Plesk-Node.js-Erweiterung)

Für einen Ubuntu-VPS ohne Plesk oder wenn Node.js bewusst per systemd/pm2 betrieben wird. Aufbau: **nginx (HTTPS) → Node.js (`server.js`, 127.0.0.1:3000) → PostgreSQL**.

Beispielwerte: Domain `beispiel.de`, Dienstbenutzer `oelkontor`, Verzeichnis `/srv/oelkontor`.

## 1. System vorbereiten

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y nginx postgresql postgresql-contrib postgresql-client certbot python3-certbot-nginx ufw git curl

# Node.js 22 LTS (NodeSource)
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
node -v

# Dienstbenutzer ohne Login-Shell-Zwang
sudo adduser --system --group --home /srv/oelkontor --shell /bin/bash oelkontor
```

## 2. Firewall

```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'     # 80 + 443
sudo ufw enable
sudo ufw status
```

PostgreSQL (5432) und die App (3000) werden **nicht** freigegeben – beide lauschen nur lokal.

## 3. Datenbank

```bash
sudo -u postgres psql <<'SQL'
CREATE ROLE oelkontor LOGIN PASSWORD 'HIER_STARKES_ZUFALLSPASSWORT';
CREATE DATABASE oelkontor OWNER oelkontor ENCODING 'UTF8' TEMPLATE template0;
SQL
```

Mehr dazu in [DATABASE.md](DATABASE.md).

## 4. Anwendung bereitstellen

```bash
sudo -u oelkontor -i
mkdir -p /srv/oelkontor/{app,storage/media,backups}
chmod 700 /srv/oelkontor/backups
cd /srv/oelkontor/app
git clone <REPOSITORY-URL> .        # oder per rsync/scp hochladen (ohne node_modules/.next/.env)
npm ci
```

`.env` anlegen (Rechte 600):

```bash
cat > /srv/oelkontor/app/.env <<'ENV'
DATABASE_URL="postgresql://oelkontor:PASSWORT@localhost:5432/oelkontor?schema=public"
APP_SECRET="…≥32 Zeichen…"
SITE_URL="https://beispiel.de"
MEDIA_DIR="/srv/oelkontor/storage/media"
BACKUP_DIR="/srv/oelkontor/backups"
CRON_TOKEN="…zufällig…"
TRUST_PROXY="true"
NODE_ENV="production"
PORT="3000"
ENV
chmod 600 /srv/oelkontor/app/.env
```

Die systemd-Unit liest `EnvironmentFile=/srv/oelkontor/.env`. Entweder die Datei dorthin legen/verlinken (`ln -s /srv/oelkontor/app/.env /srv/oelkontor/.env`) oder den Pfad in `deploy/systemd/oelkontor.service` anpassen. `server.js` lädt `app/.env` zusätzlich selbst.

```bash
npx prisma migrate deploy
npm run db:seed
npm run admin:create
npm run build
exit        # zurück zum sudo-Benutzer
```

## 5. Prozess starten

### Variante A: systemd (empfohlen)

```bash
sudo cp /srv/oelkontor/app/deploy/systemd/oelkontor.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now oelkontor
sudo systemctl status oelkontor
journalctl -u oelkontor -f          # Logs
curl -s http://127.0.0.1:3000/api/health
```

### Variante B: pm2

```bash
sudo npm install -g pm2
sudo -u oelkontor pm2 start /srv/oelkontor/app/deploy/pm2/ecosystem.config.cjs
sudo -u oelkontor pm2 save
sudo env PATH=$PATH:/usr/bin pm2 startup systemd -u oelkontor --hp /srv/oelkontor
```

Die App läuft bewusst als **eine** Instanz (kein Cluster-Modus).

## 6. nginx und HTTPS

```bash
sudo cp /srv/oelkontor/app/deploy/nginx/beispiel.de.conf /etc/nginx/sites-available/beispiel.de
# Domain im Dateiinhalt anpassen (sed -i 's/beispiel\.de/IHRE-DOMAIN/g' …)
sudo ln -s /etc/nginx/sites-available/beispiel.de /etc/nginx/sites-enabled/
sudo nginx -t
```

Zertifikat beantragen (vor dem ersten `nginx -t` mit SSL-Block ggf. zuerst nur den Port-80-Block aktivieren):

```bash
sudo certbot --nginx -d beispiel.de -d www.beispiel.de
sudo systemctl reload nginx
```

Certbot erneuert Zertifikate automatisch (`systemctl list-timers | grep certbot`).

## 7. Geplante Aufgaben

```bash
sudo tee /etc/cron.d/oelkontor <<'CRON'
# Tägliches Backup 02:30, Datenschutz-Bereinigung 03:15
30 2 * * * oelkontor APP_DIR=/srv/oelkontor/app NODE_BIN=/usr/bin /bin/bash /srv/oelkontor/app/deploy/cron/backup.sh 14 >> /srv/oelkontor/backups/cron.log 2>&1
15 3 * * * oelkontor SITE=https://beispiel.de CRON_TOKEN=IHR_TOKEN /bin/bash /srv/oelkontor/app/deploy/cron/cleanup.sh >> /srv/oelkontor/backups/cron.log 2>&1
CRON
```

(Das Token steht damit in der Prozessliste; alternativ aus einer Datei lesen oder die Cron-Datei nur für root lesbar halten.)

## 8. Update

Siehe [UPDATE-ROLLBACK.md](UPDATE-ROLLBACK.md). Neustart nach Update: `sudo systemctl restart oelkontor`.

## Hinweise

- `TRUST_PROXY=true` ist nur korrekt, wenn die App ausschließlich hinter dem vertrauenswürdigen Proxy erreichbar ist (Port 3000 nicht öffentlich, Bindung an 127.0.0.1). Sonst könnten Clients `X-Forwarded-For` fälschen und Rate-Limits umgehen.
- Medien und Backups liegen außerhalb des Code-Verzeichnisses und überstehen Updates.
- Logrotation: journald rotiert selbst; `cron.log` ggf. per logrotate begrenzen.
