# Installation auf dem VPS (Ubuntu + Plesk) – ein Befehl, danach vollautomatisch

Voraussetzung: In Plesk ist die Domain angelegt und das **Git-Add-on** zieht dieses Repository in den Ordner der Domain (`httpdocs`). Der Projektordner liegt unter `/var/www/vhosts/<Domain-Ordner>/httpdocs` (Plesk benennt den Ordner je nach Version `ölkontor.eu` oder `xn--lkontor-80a.eu`).

## 1. Code holen
Plesk → Domain → **Git** → **Pull / Deploy**.

## 2. Installation (SSH, als root) – findet den Projektordner selbst
```bash
f=$(find /var/www/vhosts -maxdepth 5 -type f -path '*/deploy/install.sh' 2>/dev/null | head -1); if [ -z "$f" ]; then echo "install.sh nicht gefunden - erst in Plesk: Domains > Git > Pull / Deploy"; else echo "Gefunden: $f"; bash "$f"; fi
```
(Wer den Pfad kennt: `cd /var/www/vhosts/ölkontor.eu/httpdocs && bash deploy/install.sh`.)

Das Skript erledigt ohne Eingaben:

1. Systempakete, PostgreSQL, Node.js 22 (bei wenig RAM zusätzlich 2 GB Swap)
2. Datenbank + Benutzer, `.env` mit zufälligen Schlüsseln (Rechte 600), `SITE_URL` in Punycode
3. `npm ci`, Migrationen, Stammdaten, Produktions-Build
4. Administrator (`melisazukic_96@hotmail.com`, zufälliges Passwort → Ausgabe und `/root/oelkontor-zugang.txt`)
5. systemd-Dienst `oelkontor`, Gesundheitsprüfung
6. Plesk-Anbindung (Apache-Proxy `vhost.conf`/`vhost_ssl.conf` → Anwendung), Let's Encrypt, HTTP→HTTPS
7. Cronjobs: Backup 03:15, Datenschutz-Bereinigung 03:40 und **automatisches Update alle 2 Minuten**

Optionen: `--domain=…`, `--port=3100`, `--admin-email=…`, `--admin-name="…"`. Das Skript ist wiederholbar; `.env`, Datenbank und Medien bleiben erhalten.

## 3. Updates – nichts einzurichten
Nach jeder Änderung im Repository genügt in Plesk **Git → Pull / Deploy**. Innerhalb weniger Minuten erkennt der Server die neuen Dateien, sichert die Datenbank, installiert, migriert, baut neu und startet den Dienst. Schlägt der Build fehl, bleibt die laufende Version aktiv.

```bash
tail -f /var/log/oelkontor-update.log      # Update-Protokoll
bash <Projektordner>/deploy/update.sh      # sofort manuell aktualisieren
```
Vorübergehend sperren: Admin → **Wartungsmodus**.

## 4. Danach im Admin (`https://ölkontor.eu/admin`)
1. Passwort ändern, **2FA aktivieren**, `/root/oelkontor-zugang.txt` löschen
2. Einstellungen → **E-Mail (SMTP)**: Zugangsdaten eintragen, „SMTP testen“
3. Einstellungen → Rechtliches: Hosting (IONOS vorbelegt) prüfen, Registernummer ergänzen
4. **Einrichtung**: Checkliste abarbeiten
5. Impressum/Datenschutz juristisch prüfen lassen (siehe `docs/RECHTLICHE-PRUEFUNG.md`)

## Betrieb
```bash
systemctl status oelkontor
journalctl -u oelkontor -f
systemctl restart oelkontor
```
Weitere Details: `docs/DEPLOYMENT-PLESK.md`, `docs/TROUBLESHOOTING.md`, `docs/BACKUP-RESTORE.md`.
