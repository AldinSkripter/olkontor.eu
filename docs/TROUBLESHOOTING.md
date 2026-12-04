# Fehlerbehebung

Erst prüfen: `curl -s https://beispiel.de/api/health` → `{"status":"ok","db":true,…}`. Bei `db:false` liegt das Problem an der Datenbankverbindung.

## Wo stehen die Logs?

| Umgebung | Ort |
|---|---|
| Plesk | *Websites & Domains → beispiel.de → Protokolle* bzw. Dateien `/var/www/vhosts/system/beispiel.de/logs/error_log`, `proxy_error_log`, `access_ssl_log`. Ausgaben der Node-App (stdout/stderr) erscheinen im Passenger-/Fehlerprotokoll. |
| systemd | `journalctl -u oelkontor -n 200 --no-pager` (live: `-f`) |
| pm2 | `pm2 logs oelkontor` |
| Anwendung | *Admin → Protokolle* (Fehlerprotokoll in der Datenbank), *Admin → E-Mail → Protokoll* |
| nginx | `/var/log/nginx/error.log` |
| PostgreSQL | `/var/log/postgresql/postgresql-*-main.log` |

## App startet nicht

`server.js` bricht mit verständlicher Meldung ab:

| Meldung | Lösung |
|---|---|
| „DATABASE_URL fehlt“ | In `.env` oder Plesk-Umgebungsvariablen setzen (siehe `.env.example`). |
| „APP_SECRET fehlt oder ist kürzer als 32 Zeichen“ | `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` und eintragen. |
| „Es gibt keinen Produktions-Build“ | `npm run build` ausführen. |
| „Port … ist bereits belegt“ | Anderen `PORT` setzen oder den laufenden Prozess beenden (`ss -ltnp | grep 3000`). Unter Plesk/Passenger den Port nicht selbst festlegen. |

### Passenger / Plesk

- **„Web application could not be started“ / 502 / 503:** Log in *Protokolle* lesen. Häufig: falscher Anwendungs-Root, Startdatei nicht `server.js`, falsche Node-Version, fehlende `.env`, fehlender Build.
- **Seite lädt, aber Änderungen sind nicht sichtbar:** *Node.js → Neu starten* (oder `touch tmp/restart.txt`). Nach `npm run build` ist immer ein Neustart nötig.
- **Dokumentenstamm:** muss auf `…/httpdocs/public` zeigen, nicht auf den Anwendungs-Root.
- **Falsche Node-Version im SSH:** `export PATH=/opt/plesk/node/22/bin:$PATH` vor `npm`/`node`.
- **`EACCES`/Rechte:** Dateien müssen dem System-Benutzer des Abonnements gehören: `chown -R beispiel_user:psacln /var/www/vhosts/beispiel.de/httpdocs`. Medien-/Backup-Ordner beschreibbar (`chmod 700`).
- **Anwendung stürzt nach Minuten ab/„Killed“:** Speichermangel – siehe unten.

## Prisma und Datenbank

| Fehler | Lösung |
|---|---|
| `Environment variable not found: DATABASE_URL` bei `prisma migrate` | `.env` im Projektordner? Befehle im Projektordner ausführen. |
| `P1001 Can't reach database server` | PostgreSQL läuft? Host/Port in `DATABASE_URL`? (`sudo systemctl status postgresql`) |
| `P1000 Authentication failed` | Passwort/Benutzer falsch; Sonderzeichen URL-kodieren. |
| `Cannot find module '@/generated/prisma/client'` / `Prisma Client did not initialize` | `npx prisma generate` (läuft sonst bei `npm ci` und `npm run build`). |
| `Migration … failed` / Drift | Nie von Hand an der Struktur ändern. Bei Fehlern Backup einspielen und Support kontaktieren; `prisma migrate resolve` nur mit Bedacht. |
| `permission denied for schema public` | `ALTER DATABASE oelkontor OWNER TO oelkontor;` (PostgreSQL ≥ 15) |

Mehr: [DATABASE.md](DATABASE.md).

## Native Pakete (argon2, sharp) {#native-pakete}

Beide Pakete laden **vorkompilierte** Binärdateien passend zur Plattform (`@node-rs/argon2-linux-x64-gnu`, `@img/sharp-linux-x64`, …). Ubuntu (glibc) ist unterstützt. Fehler wie `Cannot find module '@node-rs/argon2-linux-x64-gnu'` oder `Could not load the "sharp" module` entstehen, wenn `node_modules` auf einem **anderen Betriebssystem** installiert (z. B. unter Windows) und hochgeladen wurde.

Lösung: `node_modules` **nie hochladen**, sondern auf dem Server installieren:

```bash
rm -rf node_modules .next
npm ci
npm run build
```

- Alpine/musl: nicht getestet; Ubuntu/Debian verwenden.
- Bei `npm ci`-Netzwerkfehlern hinter Proxy: `npm config set proxy …`.
- Wenn `npm ci` zusätzlich Plattformpakete überspringt (`--omit=optional` gesetzt?), diese Option entfernen – die Binärdateien sind optionale Abhängigkeiten.

## Speicher (RAM)

`npm run build` benötigt je nach Server bis ca. 1–1,5 GB RAM. Bei 1-GB-VPS Swap anlegen:

```bash
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

Alternativ lokal bauen und `.next/` hochladen – nur mit identischer Node-Hauptversion und **auf Linux gebaut** (oder in Docker/WSL), sonst Binärunverträglichkeiten.

## E-Mail kommt nicht an

1. *Admin → E-Mail → Protokoll*: Status und Fehlertext der Nachricht ansehen, ggf. „Erneut senden“.
2. *Einstellungen → E-Mail → SMTP testen*.
3. Fehlerbilder und Zustellbarkeit: [SMTP.md](SMTP.md).

## Login gesperrt / Passwort vergessen

- Nach 5 Fehlversuchen wird das Konto 15 Minuten gesperrt; zusätzlich begrenzen Rate-Limits pro IP und E-Mail. Meldung: „Zu viele Anmeldeversuche“ → kurz warten.
- **Sofort entsperren (Serverzugang):**
  ```bash
  npm run admin:reset-2fa -- --email=inhaber@beispiel.de --unlock
  ```
  (hebt die Sperre auf, löscht die Anmelde-Zähler und beendet Sitzungen). Alternativ per SQL:
  ```sql
  UPDATE "User" SET "failedAttempts" = 0, "lockedUntil" = NULL WHERE email = 'inhaber@beispiel.de';
  DELETE FROM "RateLimit" WHERE key LIKE 'login:%';
  ```
- **Passwort vergessen:** *Admin → Passwort vergessen* (benötigt funktionierendes SMTP). Ohne SMTP: mit Serverzugang einen neuen Administrator anlegen (`npm run admin:create` mit anderer E-Mail-Adresse) und das alte Konto unter *Sicherheit → Benutzer* deaktivieren.

## Zwei-Faktor-Code verloren

1. Mit einem der **Wiederherstellungscodes** (`xxxx-xxxx`) anmelden (jeder Code gilt einmal). Danach unter *Sicherheit* 2FA neu einrichten und neue Codes erzeugen.
2. Ohne Codes, aber mit Serverzugang:
   ```bash
   npm run admin:reset-2fa -- --email=inhaber@beispiel.de          # 2FA zurücksetzen
   npm run admin:reset-2fa -- --email=inhaber@beispiel.de --all    # zusätzlich entsperren
   ```
   Der Vorgang wird im Audit-Log festgehalten. Anschließend 2FA neu einrichten.
3. Uhrzeit prüfen: TOTP-Codes setzen eine genaue Systemzeit voraus (`timedatectl`; NTP aktiv). Auch die Uhr des Smartphones muss stimmen.

## Bilder/Uploads funktionieren nicht

- `MEDIA_DIR` existiert und ist für den Dienstbenutzer beschreibbar?
- Upload > 12 MB: nginx `client_max_body_size` (siehe `deploy/nginx/`).
- `sharp`-Fehler: siehe „Native Pakete“.

## Formular sendet nicht / „Ungültige Herkunft der Anfrage“

- Die API prüft den `Origin`-Header gegen `Host`/`X-Forwarded-Host`. Hinter einem Proxy muss dieser Header (`Host` bzw. `X-Forwarded-Host`) korrekt durchgereicht werden (siehe nginx-Beispiel).
- „Zu viele Anfragen“: Rate-Limit pro IP (6/Stunde, 15/Tag je Formular). Hinter einem Proxy ohne `TRUST_PROXY=true` erscheinen alle Nutzer mit derselben IP und teilen sich das Limit.

## Sitzung bricht ständig ab

- `SITE_URL` beginnt mit `https://`? Dann sind Cookies „Secure“ – über HTTP (ohne SSL) wird nicht angemeldet. HTTPS muss aktiv sein.
- Sitzungen laufen nach 2 Stunden Inaktivität bzw. maximal 12 Stunden ab.

## Seite zeigt alte Inhalte

Inhalte werden kurz im Speicher zwischengespeichert (Sekunden). Nach Änderungen im Admin gilt: Entwürfe sind nur im Vorschau-Modus sichtbar; erst **Veröffentlichen** macht sie öffentlich.

## Support-Informationen sammeln

```bash
node -v; npm -v; cat package.json | grep '"version"'
curl -s https://beispiel.de/api/health
journalctl -u oelkontor -n 100 --no-pager        # bzw. Plesk-Log
```

Keine Passwörter, `.env`-Inhalte oder personenbezogenen Daten weitergeben.
