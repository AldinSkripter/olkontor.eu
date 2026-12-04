# Backup und Restore

Gesichert werden **zwei Dinge**: die PostgreSQL-Datenbank (alle Anfragen, Kunden, Abholungen, Angebote, Inhalte, Einstellungen, Benutzer) und der **Medienordner** (hochgeladene Bilder/Dokumente, `MEDIA_DIR`). Zusätzlich gehört der Wert `APP_SECRET` an einen sicheren Ort – ohne ihn sind verschlüsselte Einstellungen (SMTP-Passwort, 2FA-Geheimnisse) nach einem Restore nicht lesbar.

## Voraussetzungen

- `pg_dump`, `pg_restore` (Ubuntu: `sudo apt install postgresql-client`). Die Client-Version muss **mindestens** der Server-Version entsprechen.
- `tar` (auf Ubuntu vorhanden).
- Optional `PG_BIN_DIR` in `.env`, falls die PostgreSQL-Programme nicht im `PATH` liegen.
- `BACKUP_DIR` (Standard `./backups`) beschreibbar; Rechte 700.

## Backup erstellen

```bash
npm run backup
npm run backup -- --keep=14                   # Anzahl der aufbewahrten Sicherungssätze (Standard 14)
npm run backup -- --dir=/pfad/zu/backups      # anderer Zielordner
npm run backup -- --no-media                  # nur Datenbank
```

Pro Lauf entstehen im Backup-Ordner (alle mit Rechten 600):

| Datei | Inhalt |
|---|---|
| `oelkontor-JJJJMMTT-HHMMSS.dump` | Datenbank (pg_dump Custom-Format, komprimiert) |
| `oelkontor-JJJJMMTT-HHMMSS-media.tar.gz` | Medienordner |
| `oelkontor-JJJJMMTT-HHMMSS.manifest.json` | Zeitstempel, App-Version, SHA-256-Prüfsummen, Zeilenzahlen je Tabelle |

Ältere Sätze werden nach `--keep` automatisch gelöscht.

## Automatisch

Plesk-Zeitplaner / Cron: siehe [DEPLOYMENT-PLESK.md](DEPLOYMENT-PLESK.md#13-backup-einrichten) und `deploy/cron/backup.sh`.

**Wichtig – 3-2-1-Regel:** Mindestens eine Kopie außerhalb des Servers (anderer Anbieter/Standort). Beispiel:

```bash
rsync -az --delete /var/www/vhosts/beispiel.de/backups/ backup-user@backup-host:/backups/oelkontor/
```

Backups enthalten personenbezogene Daten: verschlüsselt übertragen/ablegen und Zugriff beschränken. Aufbewahrungsfristen (Löschfristen) auch für Backups beachten – die Rotation `--keep` begrenzt die Dauer.

## Restore

> **Achtung:** Ein Restore **überschreibt** den aktuellen Datenbestand der Ziel-Datenbank.

```bash
npm run restore -- --dry-run                         # prüft nur Prüfsummen und Lesbarkeit (verändert nichts)
npm run restore                                      # neueste Sicherung, mit Sicherheitsabfrage („JA“ eingeben)
npm run restore -- --set=20261204-021500             # bestimmte Sicherung
npm run restore -- --set=20261204-021500 --yes       # ohne Rückfrage
npm run restore -- --no-media                        # nur Datenbank
npm run restore -- --database-url="postgresql://…"   # in eine andere Datenbank (z. B. Testumgebung)
```

Ablauf des Skripts:

1. Manifest lesen, SHA-256 der Dateien prüfen (bricht bei Abweichung ab).
2. `pg_restore --clean --if-exists --no-owner --no-privileges --exit-on-error` in die Ziel-Datenbank.
3. Medienordner zurückspielen; der bisherige Ordner wird als `…vor-restore-<Zeitstempel>` aufgehoben, nicht gelöscht.
4. Verifikation: Tabellenanzahl und Zeilenzahlen je Tabelle gegen das Manifest (Abweichungen werden aufgelistet, Exit-Code 2).

Danach die Anwendung **neu starten** (Plesk: Node.js → Neu starten; systemd: `sudo systemctl restart oelkontor`) und prüfen: `/api/health`, Admin-Login, ein paar Datensätze.

### Restore auf einem neuen Server

1. Server nach [DEPLOYMENT-PLESK.md](DEPLOYMENT-PLESK.md) bzw. [DEPLOYMENT-SSH.md](DEPLOYMENT-SSH.md) einrichten bis einschließlich `npm ci` und `.env` (mit **demselben `APP_SECRET`**).
2. Leere Datenbank anlegen, `npx prisma migrate deploy` ausführen (optional – der Dump enthält das Schema; bei Versionsunterschieden danach erneut `migrate deploy`).
3. Backup-Dateien in `BACKUP_DIR` kopieren, `npm run restore`.
4. `npm run build`, App starten.

### Teil-Wiederherstellung

Einzelne Tabellen: `pg_restore --list oelkontor-….dump` zeigt Inhalte; `pg_restore --data-only --table=Customer -d <Ziel-DB> oelkontor-….dump`. Vorher in eine **Test-Datenbank** wiederherstellen und prüfen.

## Restore regelmäßig testen

Ein Backup ist erst gültig, wenn ein Restore funktioniert. Quartalsweise:

```bash
# Test-Datenbank anlegen
sudo -u postgres psql -c "CREATE DATABASE oelkontor_restore_test OWNER oelkontor ENCODING 'UTF8' TEMPLATE template0;"
npm run restore -- --yes --no-media --database-url="postgresql://oelkontor:PASSWORT@localhost:5432/oelkontor_restore_test?schema=public"
# Ergebnis: „Alle Zeilenzahlen stimmen mit dem Manifest überein.“
sudo -u postgres psql -c "DROP DATABASE oelkontor_restore_test;"
```

## Plesk Backup Manager (ergänzend)

Der Plesk Backup Manager sichert Dateien und Plesk-Datenbanken ebenfalls. Er ersetzt `npm run backup` nicht zwingend, ist aber eine sinnvolle zweite Ebene (z. B. für Konfiguration, Zertifikate, Mail).
