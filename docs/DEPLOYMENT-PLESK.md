# Installation auf Ubuntu-VPS mit Plesk

Diese Anleitung bringt Öl-Kontor in Betrieb: Domain, Node.js-App in Plesk, PostgreSQL, SSL, SMTP, Backup. Der reine SSH-Weg ohne Plesk-Node.js-Erweiterung steht in [DEPLOYMENT-SSH.md](DEPLOYMENT-SSH.md).

**Ausgangslage:** Ubuntu 22.04/24.04 LTS, Plesk Obsidian, Root- oder sudo-Zugriff per SSH, Zugriff auf die DNS-Einstellungen der Domain.

Beispielwerte in dieser Anleitung: Domain `beispiel.de`, Kundenverzeichnis `/var/www/vhosts/beispiel.de`, System-Benutzer des Abonnements `beispiel_user`. Bitte an die eigene Umgebung anpassen.

---

## 1. Domain in Plesk anlegen

1. **DNS:** Beim Domain-Anbieter einen **A-Record** (und optional AAAA) für `beispiel.de` **und** `www.beispiel.de` auf die IP-Adresse des VPS setzen. Wenn Plesk auch den DNS-Dienst übernimmt: Nameserver beim Registrar auf den VPS zeigen lassen.
2. In Plesk: **Websites & Domains → Domain hinzufügen → Leere Website**. Domainnamen eintragen, Abonnement/Benutzer anlegen, **SSH-Zugriff** für den System-Benutzer aktivieren (Websites & Domains → Webhosting-Zugriff → Zugriff auf Server über SSH: `/bin/bash`).
3. Warten, bis DNS propagiert ist (`nslookup beispiel.de`).

## 2. Node.js-Erweiterung und Version

1. **Erweiterungen → Node.js** installieren (falls noch nicht vorhanden). Eine **LTS-Version ≥ 20.9** wählen, empfohlen **22**. Installierte Versionen: *Tools & Einstellungen → Node.js*.
2. In *Websites & Domains → beispiel.de → Node.js* wird die App später konfiguriert (Schritt 10).
3. Für SSH-Befehle denselben Node verwenden:
   ```bash
   export PATH=/opt/plesk/node/22/bin:$PATH
   node -v    # ≥ v20.9
   ```
   (Pfad je nach installierter Version, z. B. `/opt/plesk/node/22/bin`.)

## 3. PostgreSQL bereitstellen

Öl-Kontor benötigt **PostgreSQL ≥ 14** (getestet mit 16/17). MariaDB wird nicht unterstützt.

**Variante A – Plesk-Datenbankserver (empfohlen, wenn PostgreSQL schon in Plesk eingebunden ist)**

1. Falls nicht vorhanden: `sudo apt update && sudo apt install -y postgresql postgresql-contrib`
2. *Tools & Einstellungen → Datenbankserver → Datenbankserver hinzufügen*: Typ PostgreSQL, Host `localhost`, Administrator-Zugang (Rolle `postgres` mit Passwort; z. B. `sudo -u postgres psql -c "ALTER USER postgres PASSWORD '…'"`).
3. *Websites & Domains → beispiel.de → Datenbanken → Datenbank hinzufügen*: Name `oelkontor`, Datenbankserver = PostgreSQL, Benutzer `oelkontor` mit **starkem, zufälligem Passwort**.
4. Plesk legt die Datenbank in der Regel mit UTF-8 an. Prüfen: `sudo -u postgres psql -c "\l oelkontor"` → Encoding `UTF8`.

**Variante B – manuell per SSH (root)**

```bash
sudo -u postgres psql <<'SQL'
CREATE ROLE oelkontor LOGIN PASSWORD 'HIER_STARKES_ZUFALLSPASSWORT';
CREATE DATABASE oelkontor OWNER oelkontor ENCODING 'UTF8' TEMPLATE template0;
SQL
```

Zeichensatz und Kollation siehe [DATABASE.md](DATABASE.md). Die Verbindung wird als `DATABASE_URL` in Schritt 6 eingetragen:

```
postgresql://oelkontor:PASSWORT@localhost:5432/oelkontor?schema=public
```

Sonderzeichen im Passwort müssen URL-kodiert werden (`@` → `%40`, `/` → `%2F`, `:` → `%3A`, `#` → `%23`). Am einfachsten ein Passwort aus Buchstaben und Ziffern verwenden.

## 4. Projekt auf den Server übertragen

Zielordner (Anwendungs-Root): `/var/www/vhosts/beispiel.de/httpdocs`.

Ohne `node_modules`, `.next`, `.env`, `.devdb`, `storage`, `backups`, `.git` übertragen:

```bash
# Von Ihrem Rechner (rsync über SSH):
rsync -avz --delete \
  --exclude node_modules --exclude .next --exclude .env --exclude .devdb \
  --exclude storage --exclude backups --exclude .git --exclude .shots \
  ./ beispiel_user@SERVER:/var/www/vhosts/beispiel.de/httpdocs/
```

Alternativen: `git clone` direkt auf dem Server oder SFTP/Plesk-Dateimanager (ZIP hochladen und entpacken). Wichtig: Dateien müssen dem System-Benutzer des Abonnements gehören (`chown -R beispiel_user:psacln …`).

## 5. Abhängigkeiten installieren

Per SSH als Abonnement-Benutzer (nicht als root):

```bash
cd /var/www/vhosts/beispiel.de/httpdocs
export PATH=/opt/plesk/node/22/bin:$PATH
npm ci
```

`npm ci` installiert exakt die Versionen aus `package-lock.json` und führt `prisma generate` aus (postinstall). **Nicht** mit `--omit=dev` installieren: Build und `prisma migrate deploy` benötigen die Entwicklungs-Abhängigkeiten. Auch nach dem Build nicht mit `npm prune` entfernen.

> Die Plesk-Schaltfläche „NPM install“ funktioniert ebenfalls, SSH ist aber zuverlässiger und zeigt Fehlermeldungen vollständig an.

Die nativen Pakete `@node-rs/argon2` und `sharp` bringen vorkompilierte Linux-Binärdateien mit (glibc/x64 und arm64). Ein C-Compiler ist nicht nötig. Probleme: [TROUBLESHOOTING.md](TROUBLESHOOTING.md#native-pakete).

## 6. Umgebungsvariablen (.env)

```bash
cp .env.example .env
chmod 600 .env
nano .env
```

Pflichtwerte:

| Variable | Wert |
|---|---|
| `DATABASE_URL` | aus Schritt 3 |
| `APP_SECRET` | zufällig, ≥ 32 Zeichen: `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |
| `SITE_URL` | `https://beispiel.de` (oder `https://www.beispiel.de`, genau die Adresse, unter der die Seite erreichbar sein soll; leer lassen, wenn die Domain erst später feststeht – dann im Admin eintragen) |
| `MEDIA_DIR` | Absoluter Pfad, z. B. `/var/www/vhosts/beispiel.de/storage/media` (außerhalb des Document Root, beschreibbar) |
| `BACKUP_DIR` | Absoluter Pfad, z. B. `/var/www/vhosts/beispiel.de/backups` |
| `CRON_TOKEN` | zufälliger Wert für den Bereinigungsauftrag (leer = Endpunkt deaktiviert) |
| `TRUST_PROXY` | `true` (Plesk/nginx reicht die Client-IP in `X-Forwarded-For` weiter) |

```bash
mkdir -p /var/www/vhosts/beispiel.de/storage/media /var/www/vhosts/beispiel.de/backups
chmod 700 /var/www/vhosts/beispiel.de/backups
```

**Alternative:** Variablen statt in `.env` in Plesk unter *Node.js → Benutzerdefinierte Umgebungsvariablen* eintragen. `server.js` liest zuerst die Plesk-Variablen, danach `.env` (bereits gesetzte Variablen werden nicht überschrieben).

> **`APP_SECRET` nach der Inbetriebnahme nie mehr ändern.** Sonst sind verschlüsselte Werte (SMTP-Passwort, 2FA-Geheimnisse) nicht mehr lesbar. Bewahren Sie den Wert zusammen mit den Backups sicher auf.

## 7. Datenbank einrichten

```bash
npx prisma migrate deploy     # legt alle Tabellen an
npm run db:seed               # Standard-Stammdaten (Leistungen, Zielgruppen, FAQ, Einsatzgebiete – idempotent)
```

Alternativ beides geführt: `npm run setup` (prüft Umgebung, migriert, seedet).

Die Einsatzgebiete (Städte) werden angelegt, aber **nicht** als bestätigt veröffentlicht. Nur „Baden-Württemberg“ ist vorab aktiv. Die Bestätigung erfolgt im Admin.

## 8. Ersten Administrator anlegen

```bash
npm run admin:create
```

Das Skript fragt E-Mail, Name und Passwort (verdeckt) ab. Es gibt **kein Standardpasswort**. Passwortregeln: mindestens 12 Zeichen, drei Zeichenarten. Weitere Benutzer lassen sich später im Admin (*Sicherheit*) anlegen.

## 9. Produktions-Build

```bash
npm run build
```

Erzeugt `.next/` (inkl. `prisma generate`). Für den Produktions-Build mit Webpack muss die Datenbank erreichbar und migriert sein. Dauer: wenige Minuten, Arbeitsspeicher ≥ 1 GB frei (bei kleinen VPS ggf. Swap anlegen, siehe Fehlerbehebung).

## 10. Node.js-App in Plesk konfigurieren

*Websites & Domains → beispiel.de → Node.js*:

| Einstellung | Wert |
|---|---|
| Node.js-Version | 22 (LTS ≥ 20.9) |
| Paketmanager | npm |
| **Dokumentenstamm** | `/httpdocs/public` |
| **Anwendungsmodus** | `production` |
| Anwendungs-URL | `https://beispiel.de` |
| **Anwendungs-Root** | `/httpdocs` |
| **Anwendungs-Startdatei** | `server.js` |

Der Dokumentenstamm zeigt auf `public/`; so sind `.env`, Quelltext und Backups nicht über das Web erreichbar. `server.js` ist CommonJS und startet Next.js programmgesteuert – Phusion Passenger lädt die Startdatei per `require` und leitet `listen()` auf seinen Socket um (Port aus `process.env.PORT`). Es wird **kein** Standalone-Output verwendet.

Dann **App aktivieren** bzw. **Neu starten**. Prüfen:

```bash
curl -s https://beispiel.de/api/health
# {"status":"ok","db":true,"time":"…"}
```

Wenn `server.js` wegen fehlender Variablen abbricht, steht die Ursache auf Deutsch im Log (Plesk: *Websites & Domains → Protokolle*, bzw. `/var/www/vhosts/system/beispiel.de/logs/error_log`).

## 11. SSL/TLS und HTTPS

1. *Websites & Domains → beispiel.de → SSL/TLS-Zertifikate → Kostenloses Zertifikat von Let's Encrypt*: Domain **und** `www`-Alias auswählen, E-Mail-Adresse angeben, **Zertifikat installieren**.
2. *Hosting-Einstellungen*: **„Permanente SEO-sichere 301-Weiterleitung von HTTP auf HTTPS“** aktivieren. Außerdem die bevorzugte Domain (mit/ohne `www`) festlegen und die andere Variante per 301 weiterleiten lassen – passend zu `SITE_URL`.
3. HSTS: Die Anwendung sendet bereits `Strict-Transport-Security: max-age=31536000; includeSubDomains`. Eine zusätzliche Plesk-Einstellung ist nicht nötig. Erst aktivieren, wenn HTTPS dauerhaft funktioniert.
4. Test: <https://www.ssllabs.com/ssltest/> sowie `curl -sI https://beispiel.de | grep -i strict`.

Das Zertifikat verlängert Plesk automatisch.

## 12. SMTP einrichten

Ausführlich in [SMTP.md](SMTP.md). Kurzfassung:

1. Plesk: *Mail → E-Mail-Adresse erstellen*, z. B. `anfragen@beispiel.de` (Postfach für den Versand). Passwort vergeben.
2. Im Admin *Einstellungen → E-Mail (SMTP)*: Host (`mail.beispiel.de` oder Servername, muss zum Zertifikat passen), Port `587` + STARTTLS, Benutzername = volle E-Mail-Adresse, Passwort, Absendername „Öl-Kontor“, Absenderadresse, Empfängeradresse für Benachrichtigungen.
3. *SMTP testen* (Verbindung + Testnachricht).
4. SPF, DKIM, DMARC in Plesk/DNS aktivieren (siehe SMTP.md), damit E-Mails nicht im Spam landen.

## 13. Backup einrichten

Ausführlich in [BACKUP-RESTORE.md](BACKUP-RESTORE.md).

```bash
sudo apt install -y postgresql-client      # für pg_dump/pg_restore (falls nicht vorhanden)
npm run backup                              # Testlauf
```

Plesk-Zeitplaner (*Tools & Einstellungen → Geplante Aufgaben* oder je Abonnement *Geplante Aufgaben*), Aufgabentyp **Shell-Befehl**, täglich 02:30:

```
/bin/bash -lc 'cd /var/www/vhosts/beispiel.de/httpdocs && export PATH=/opt/plesk/node/22/bin:$PATH && npm run backup -- --keep=14'
```

Zusätzlich täglich die Datenschutz-Bereinigung (Löschfristen, nur wenn `CRON_TOKEN` gesetzt):

```
curl -fsS -X POST -H "Authorization: Bearer IHR_CRON_TOKEN" https://beispiel.de/api/cron/cleanup
```

Beispiele: `deploy/cron/`. **Sicherungen zusätzlich außerhalb des Servers speichern** (Plesk Backup Manager, rsync, Objektspeicher).

## 14. Update-Prozedur

Kurzfassung (Details: [UPDATE-ROLLBACK.md](UPDATE-ROLLBACK.md)):

```bash
cd /var/www/vhosts/beispiel.de/httpdocs
export PATH=/opt/plesk/node/22/bin:$PATH
npm run backup                         # 1. Sicherung
# 2. neuen Code übertragen (rsync/git pull)
npm ci                                 # 3. Abhängigkeiten
npx prisma migrate deploy              # 4. Migrationen
npm run build                          # 5. Build
# 6. Plesk: Node.js → „Neu starten“ (oder: touch tmp/restart.txt)
curl -s https://beispiel.de/api/health # 7. Prüfung
```

## 15. Rollback

Schlägt ein Update fehl:

1. Vorherigen Code wiederherstellen (Git-Tag/alte Kopie) und `npm ci && npm run build`.
2. Falls Migrationen gelaufen sind, die Datenbank aus der Sicherung vor dem Update zurückspielen: `npm run restore -- --set=<Zeitstempel>`.
3. App neu starten, `/api/health` prüfen.

Siehe [UPDATE-ROLLBACK.md](UPDATE-ROLLBACK.md).

---

## Nach der Installation

1. Im Admin anmelden (`https://beispiel.de/admin`), 2FA unter *Sicherheit* aktivieren.
2. Unter **Einrichtung** die offenen Punkte abarbeiten (Inhaber, E-Mail, Rechtsangaben, Einsatzgebiete, SMTP …) – siehe [PRE-LAUNCH-CHECKLIST.md](PRE-LAUNCH-CHECKLIST.md).
3. Rechtstexte prüfen (lassen), Impressum/Datenschutz freigeben.
4. Anfrageformular mit einer echten Test-Anfrage prüfen (E-Mails kommen an?).
5. Search Console / Bing Webmaster einrichten ([GOOGLE-BUSINESS-PROFILE.md](GOOGLE-BUSINESS-PROFILE.md)).
