# Installation auf dem VPS (Ubuntu + Plesk) – ein Befehl

Diese Anleitung geht davon aus: Sie haben in Plesk die Domain angelegt und das **Git-Add-on** so eingerichtet, dass es dieses Repository in den Ordner der Domain zieht (z. B. `/var/www/vhosts/IHRE-DOMAIN/httpdocs`).

## 1. Code per Plesk-Git holen
Plesk → Domain → **Git** → Repository hinzufügen → **Pull / Deploy**. Danach liegt das Projekt im Domain-Ordner.

## Beispiel für die Domain ölkontor.eu
Plesk speichert Umlaut-Domains in Punycode. Der Projektordner ist daher:
```
/var/www/vhosts/xn--lkontor-80a.eu/httpdocs
```
Befehl: `cd /var/www/vhosts/xn--lkontor-80a.eu/httpdocs && bash deploy/install.sh`

## 2. Alles automatisch installieren (per SSH, als root)
```bash
sudo -i
cd /var/www/vhosts/IHRE-DOMAIN/httpdocs && bash deploy/install.sh
```
Das Skript erledigt ohne weitere Eingaben:

1. Systempakete, PostgreSQL und Node.js 22 installieren (bei wenig RAM zusätzlich 2 GB Swap)
2. Datenbank und Datenbankbenutzer anlegen, `.env` mit zufälligen Schlüsseln erzeugen (Rechte 600)
3. `npm ci`, Datenbank-Migrationen, Standard-Stammdaten, Produktions-Build
4. Administrator anlegen (E-Mail `melisazukic_96@hotmail.com`, zufälliges Passwort, wird am Ende angezeigt und in `/root/oelkontor-zugang.txt` gespeichert)
5. systemd-Dienst `oelkontor` einrichten und starten, Gesundheitsprüfung
6. Plesk-nginx so konfigurieren, dass die Domain auf die Anwendung zeigt; Let's-Encrypt-Zertifikat anfordern und HTTP→HTTPS umleiten (sofern die Domain schon auf den Server zeigt)
7. Cronjobs: tägliches Backup (03:15), Datenschutz-Bereinigung (03:40)

Optionen (alle optional): `--domain=beispiel.de`, `--port=3100`, `--admin-email=…`, `--admin-name="…"`.
Das Skript kann **jederzeit erneut** ausgeführt werden – vorhandene `.env`, Datenbank und Medien bleiben unverändert.

## 3. Danach im Admin (`https://IHRE-DOMAIN/admin`)
1. Mit den ausgegebenen Zugangsdaten anmelden, **Passwort ändern**, **2FA aktivieren**, Datei `/root/oelkontor-zugang.txt` löschen
2. Einstellungen → **E-Mail (SMTP)**: Zugangsdaten des Postfachs eintragen und „SMTP testen“
3. Einstellungen → Rechtliches: Hosting-Anbieter ist mit IONOS SE vorbelegt (Angaben prüfen); ggf. Handelsregisternummer ergänzen
4. **Einrichtung**: Checkliste abarbeiten (Einsatzgebiete bestätigen, Fotos hochladen, Konditionen festlegen)
5. Impressum/Datenschutz juristisch prüfen lassen

## 4. Updates
Plesk → Git → **Zusätzliche Bereitstellungsaktionen** (nach dem Pull ausführen):
```bash
bash deploy/update.sh
```
Das Update sichert die Datenbank, installiert Abhängigkeiten, migriert, baut neu und startet den Dienst. Schlägt der Build fehl, bleibt die laufende Version aktiv.
Manuell: `cd /var/www/vhosts/IHRE-DOMAIN/httpdocs && bash deploy/update.sh`

## Betrieb
```bash
systemctl status oelkontor        # Status
journalctl -u oelkontor -f        # Live-Log
systemctl restart oelkontor       # Neustart
```
Wartungsarbeiten: Admin → **Wartungsmodus** schaltet eine professionelle Wartungsseite für Besucher ein.
Weitere Details: `docs/DEPLOYMENT-PLESK.md`, `docs/TROUBLESHOOTING.md`, `docs/BACKUP-RESTORE.md`.
