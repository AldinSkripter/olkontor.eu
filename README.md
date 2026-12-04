# Öl-Kontor – Website, Admin, CRM und Abholungsverwaltung

> **Installation auf dem VPS (Ubuntu + Plesk):** [docs/INSTALLATION-VPS.md](docs/INSTALLATION-VPS.md) – ein Befehl: `bash deploy/install.sh`

Komplettes digitales Geschäftssystem für **Öl-Kontor** (Ankauf und Abholung von gebrauchtem Speiseöl und pflanzlichen Fetten, Lauf / Baden-Württemberg):

- Öffentliche Website auf Deutsch (Startseite, Leistungen, Zielgruppen, Ablauf, Einsatzgebiete, FAQ, Kontakt, Impressum, Datenschutz, lokale Landingpages)
- Online-Anfrage „Angebot anfordern“ mit Datenbank, Anfragenummer, E-Mail an Administrator und Kunde
- Administration unter `/admin`: Dashboard, Anfragen, Nachrichten, CRM (Kunden), Abholungen (Kalender), Angebote (PDF + E-Mail), CMS (Inhalte, Medien, Leistungen, Einsatzgebiete, FAQ, SEO, Weiterleitungen), Marketing, E-Mail-Vorlagen, Einstellungen, Einrichtungs-Checkliste, Sicherheit (2FA), Datenschutz-Werkzeuge, Protokolle
- Eigenes Marken-Paket (Logo als SVG/PNG, Favicons, Open Graph) – siehe `brand/BRAND-GUIDELINES.md`
- Self-hosted: läuft auf einem Ubuntu-VPS mit Plesk (Node.js-Erweiterung) oder per systemd/pm2 hinter nginx. **Keine** Abhängigkeit von Vercel, Firebase, Supabase o. Ä.

> **Wichtig:** Rechtstexte (Impressum, Datenschutzerklärung) sind **Entwürfe** und müssen vor der Veröffentlichung geprüft werden. Fehlende Unternehmensdaten (Inhaber, E-Mail, Steuerangaben, Domain …) werden im Admin unter **Einrichtung** erfasst – nichts davon ist im Code hartkodiert. Siehe [docs/PRE-LAUNCH-CHECKLIST.md](docs/PRE-LAUNCH-CHECKLIST.md).

## Technologie

| Baustein | Wahl | Begründung |
|---|---|---|
| Framework | **Next.js 16** (App Router), **React 19**, **TypeScript** | Serverseitiges Rendering für SEO, Server Actions, ein Prozess für Website + Admin + API |
| Styling | **Tailwind CSS 4** mit eigenen Design-Tokens | Kleines CSS, konsistentes Design-System |
| Datenbank | **PostgreSQL** + **Prisma 7** (Migrationen) | Stabil, auf Ubuntu/Plesk verfügbar, typsicherer Zugriff |
| Validierung | **Zod** (Client und Server dieselben Schemas) | Zentrale, typsichere Validierung |
| Authentifizierung | Eigene Sitzungen (Cookie, HttpOnly), **Argon2id** (`@node-rs/argon2`), TOTP-2FA (`otpauth`) | Keine externe Plattform nötig |
| E-Mail | **nodemailer** (SMTP, Plesk-kompatibel) | Konfigurierbar im Admin, Fehlerprotokoll + erneuter Versand |
| PDF | **pdf-lib** | Reines JavaScript, keine Systemabhängigkeiten |
| Bilder | **sharp** (WebP-Varianten, Prüfung der Dateitypen) | Optimierte Medien, vorkompilierte Binärdateien für Linux |
| Tests | **Vitest** (Unit/Integration), **Playwright** (E2E) | siehe [docs/TESTING.md](docs/TESTING.md) |
| Schriften | Bricolage Grotesque, Hanken Grotesk (lokal, SIL OFL 1.1) | Keine Verbindung zu Google Fonts |

## Verzeichnisstruktur

```
prisma/                 Schema, Migrationen, Seed (Stammdaten)
src/app/(site)/         Öffentliche Seiten
src/app/admin/          Administration (Login unter (auth), Bereiche unter (panel))
src/app/api/            Öffentliche und interne API-Endpunkte
src/components/         UI (site, admin, ui, brand, consent)
src/lib/                Geschäftslogik: auth, email, content (CMS), settings, services, pdf, validation …
src/proxy.ts            Security-Header, CSP, Weiterleitungen
public/brand/           Logo-Paket (SVG, PNG, ICO, OG)
brand/                  Brand Guidelines und Vorlagen (Quellen)
scripts/                Setup, Admin anlegen, Backup/Restore, Dev-Datenbank, Branding-Build
server.js               Startdatei für Plesk (Passenger) / systemd / pm2
deploy/                 Beispielkonfigurationen (systemd, nginx, Cron)
docs/                   Dokumentation
tests/                  Unit-, Integrations- und E2E-Tests
```

## Lokale Entwicklung

Voraussetzungen: Node.js ≥ 20.9 (empfohlen 22 LTS).

```bash
npm install                       # installiert Abhängigkeiten und generiert den Prisma-Client
cp .env.example .env              # dann DATABASE_URL, APP_SECRET anpassen
npm run db:dev                    # startet ein eingebettetes PostgreSQL (nur Entwicklung) auf Port 54329
#   Verbindung: postgresql://oelkontor:oelkontor_dev@localhost:54329/oelkontor?schema=public
npm run db:migrate                # Migrationen anwenden (prisma migrate deploy)
npm run db:seed                   # Standard-Stammdaten (Leistungen, FAQ, Einsatzgebiete …)
npm run admin:create              # ersten Administrator anlegen (Passwort wird abgefragt, kein Standardpasswort)
npm run dev                       # http://localhost:3000
```

`npm run db:dev` läuft im Vordergrund und muss in einem eigenen Terminal offen bleiben. In Produktion wird **kein** eingebettetes PostgreSQL verwendet, sondern der PostgreSQL-Server des VPS (siehe [docs/DATABASE.md](docs/DATABASE.md)).

## Skripte

| Befehl | Zweck |
|---|---|
| `npm run dev` | Entwicklungsserver |
| `npm run build` | Produktions-Build (enthält `prisma generate`) |
| `npm run start` / `npm run start:plesk` | Produktionsstart (`next start` bzw. `server.js`) |
| `npm run setup` | Prüft Umgebung, wendet Migrationen an, legt Stammdaten an |
| `npm run db:migrate` / `db:migrate:dev` / `db:generate` / `db:seed` | Datenbank |
| `npm run db:dev` | Eingebettetes PostgreSQL (nur Entwicklung) |
| `npm run admin:create` | Administrator anlegen |
| `npm run admin:reset-2fa -- --email=…` | 2FA zurücksetzen / Konto entsperren (Notfall, Serverzugang nötig) |
| `npm run backup` / `npm run restore` | Datenbank + Medien sichern / wiederherstellen |
| `npm run brand` | Logo-/Branding-Dateien neu erzeugen |
| `npm run typecheck` / `lint` / `test` / `test:e2e` | Qualitätssicherung |

## Sicherheit in Kürze

Argon2id-Passwörter, HttpOnly-/SameSite-Cookies (`__Host-`-Präfix über HTTPS), Sitzungen mit Inaktivitäts- und Maximaldauer, Brute-Force-Sperre, optionale TOTP-2FA mit Wiederherstellungscodes, Rate-Limiting (Datenbank), Honeypot + Zeitprüfung + Duplikatschutz bei Formularen, Origin-Prüfung, CSP mit Nonce, HSTS und weitere Security-Header, AES-256-GCM-Verschlüsselung gespeicherter Zugangsdaten (SMTP), sicherer Datei-Upload, Audit-Log. Details: [docs/SECURITY.md](docs/SECURITY.md).

## Dokumentation

- Installation: [Plesk](docs/DEPLOYMENT-PLESK.md) · [SSH/systemd/nginx](docs/DEPLOYMENT-SSH.md) · [Datenbank](docs/DATABASE.md) · [SMTP](docs/SMTP.md)
- Betrieb: [Backup & Restore](docs/BACKUP-RESTORE.md) · [Update & Rollback](docs/UPDATE-ROLLBACK.md) · [Fehlerbehebung](docs/TROUBLESHOOTING.md) · [Sicherheit](docs/SECURITY.md)
- Nutzung: [Admin-Handbuch](docs/ADMIN-HANDBUCH.md) · [Inhalte pflegen](docs/CONTENT.md)
- Marketing/SEO: [Google Business Profile](docs/GOOGLE-BUSINESS-PROFILE.md) · [Google Ads](docs/GOOGLE-ADS.md)
- Sonstiges: [Lizenzen/Assets](docs/LICENSES-ASSETS.md) · [Tests](docs/TESTING.md) · [Vor dem Livegang](docs/PRE-LAUNCH-CHECKLIST.md) · [Brand Guidelines](brand/BRAND-GUIDELINES.md)

## Lizenz und Nutzung

Quelltext und Markenmaterial gehören dem Auftraggeber (Öl-Kontor). Eingesetzte Drittkomponenten behalten ihre Lizenzen (siehe `docs/LICENSES-ASSETS.md`).
