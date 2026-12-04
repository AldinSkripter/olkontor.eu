# Update und Rollback

## Vor jedem Update

1. **Backup:** `npm run backup` – und prüfen, dass `oelkontor-….manifest.json` neu angelegt wurde.
2. Aktuelle Version notieren (`git rev-parse --short HEAD` oder Versionsordner).
3. Wartungsfenster wählen. Optional den **Wartungsmodus** einschalten (*Admin → Wartung*): Besucher sehen dann eine Wartungsseite (HTTP 503, Telefonnummer bleibt sichtbar), Formular-Absendungen werden abgewiesen, angemeldete Administratoren sehen weiterhin die echte Seite. Nach dem Update wieder ausschalten. Ohne Wartungsmodus beträgt die Downtime beim Neustart in der Regel nur Sekunden bis wenige Minuten.

## Update durchführen

```bash
cd /var/www/vhosts/beispiel.de/httpdocs                 # bzw. /srv/oelkontor/app
export PATH=/opt/plesk/node/22/bin:$PATH                # nur Plesk
npm run backup

# Neuen Code bereitstellen – eine der Varianten:
git pull --ff-only                                      # (a) Git
# rsync -avz --delete --exclude node_modules --exclude .next --exclude .env --exclude storage --exclude backups ./ server:/…/   # (b) rsync von Ihrem Rechner

npm ci                                                  # Abhängigkeiten exakt nach package-lock.json
npx prisma migrate deploy                               # Datenbank-Migrationen
npm run db:seed                                         # optional: legt neue Standard-Stammdaten an (überschreibt nichts)
npm run build                                           # Produktions-Build
```

Neustart:

- **Plesk:** *Websites & Domains → Node.js → Neu starten* (oder `mkdir -p tmp && touch tmp/restart.txt`).
- **systemd:** `sudo systemctl restart oelkontor`
- **pm2:** `pm2 restart oelkontor`

Prüfen:

```bash
curl -s https://beispiel.de/api/health
```

und im Browser: Startseite, `/angebot-anfordern` (Absenden einer Test-Anfrage, anschließend im Admin löschen/auf „Spam“ setzen), Admin-Login.

> Wenn `npm run build` während des laufenden Betriebs im gleichen Ordner ausgeführt wird, kann die Seite kurz fehlerhaft antworten. Für nahezu unterbrechungsfreie Updates in ein neues Verzeichnis bauen (`app-neu`), dann das Verzeichnis tauschen (siehe „Versionsordner“).

## Versionsordner (optional, erleichtert Rollback)

```
/srv/oelkontor/
  releases/2026-12-04/      # je Release ein Ordner (Code + .next, ohne .env/storage)
  current -> releases/2026-12-04
  shared/.env, shared/storage, shared/backups
```

Update = neuen Release-Ordner bauen, `.env` verlinken, `ln -sfn releases/NEU current`, Dienst neu starten. Rollback = Symlink zurücksetzen. Sinnvoll, wenn häufig aktualisiert wird; für gelegentliche Updates genügt das einfache Verfahren oben.

## Dependencies aktualisieren

Quartalsweise: `npm outdated`, `npm audit`. Sicherheitsupdates einspielen (`npm update` für Patch-Versionen), danach `npm run typecheck && npm test && npm run build`. Größere Versionssprünge (Next.js, Prisma) zuerst in einer Testumgebung prüfen.

## Rollback

Fall 1 – **nur Code fehlerhaft, keine Migration gelaufen:**

```bash
git checkout <vorherige-Version>       # oder alten Release-Ordner/Symlink
npm ci && npm run build
# App neu starten, /api/health prüfen
```

Fall 2 – **Migration gelaufen und Daten/Struktur beschädigt oder inkompatibel:**

1. App stoppen (Plesk: „Deaktivieren“; systemd: `sudo systemctl stop oelkontor`).
2. Alten Code wiederherstellen (wie Fall 1), aber **noch nicht starten**.
3. Datenbank aus der Sicherung **vor** dem Update zurückspielen:
   ```bash
   npm run restore -- --set=<Zeitstempel-vor-dem-Update>
   ```
   (Datenänderungen seit dem Backup – neue Anfragen – gehen dabei verloren; ggf. vorher mit `npm run backup` den aktuellen Stand zusätzlich sichern und neue Anfragen aus dem E-Mail-Postfach nacherfassen.)
4. `npm ci && npm run build`, App starten, prüfen.

Migrationen werden von Prisma nicht automatisch zurückgerollt. Deshalb ist das Backup vor jedem Update Pflicht.

## Notfall: App startet nach Update nicht

1. Log lesen (Plesk: Protokolle / `error_log`; systemd: `journalctl -u oelkontor -n 100`). `server.js` nennt fehlende Variablen oder einen fehlenden Build auf Deutsch.
2. Häufige Ursachen: `npm run build` nicht ausgeführt, `.env` ohne neue Pflichtvariable (siehe `.env.example`), Migration nicht angewendet.
3. Rollback wie oben.

Weitere Hilfe: [TROUBLESHOOTING.md](TROUBLESHOOTING.md).
