# Sicherheitskonzept

Stand der Umsetzung im Code und Hinweise für den Betrieb. Sicherheit ist nur so stark wie der Server: bitte auch die Betriebs-Checkliste am Ende abarbeiten.

## Anwendungsschutz

### Authentifizierung und Sitzungen

- **Passwörter:** Argon2id (19 MiB Speicher, 2 Durchläufe, 1 Thread). Richtlinie: mindestens 12 Zeichen, drei Zeichenarten, keine gängigen Passwörter, kein Name/E-Mail-Anteil. **Kein Standardpasswort** – der erste Administrator wird per CLI angelegt (`npm run admin:create`).
- **Sitzungen:** Zufälliges 256-Bit-Token im Cookie; in der Datenbank wird nur der SHA-256-Hash gespeichert. Cookie `HttpOnly`, `SameSite=Lax`, `Secure` und Präfix `__Host-` (sobald HTTPS/`SITE_URL=https://…`). Ablauf: **2 Stunden Inaktivität**, spätestens **12 Stunden**; Zwischensitzung beim 2FA-Schritt nur 10 Minuten. Sitzungen sind einzeln und gesammelt widerrufbar (Admin → Sicherheit).
- **Brute-Force-Schutz:** Konto-Sperre nach 5 Fehlversuchen für 15 Minuten; zusätzlich Rate-Limits (15 Versuche/15 min je IP, 8 je E-Mail). Gleichförmige Fehlermeldung und Dummy-Hash verhindern Rückschlüsse, ob ein Konto existiert.
- **2FA (optional, empfohlen):** TOTP (Authenticator-App), 8 Einmal-Wiederherstellungscodes (nur Hash gespeichert). Das TOTP-Geheimnis wird verschlüsselt gespeichert.
- **Passwort zurücksetzen:** Einmal-Token (nur Hash gespeichert), 60 Minuten gültig, Rate-Limits; nach Änderung werden alle Sitzungen beendet. Antwort ist unabhängig davon, ob die Adresse existiert.
- **Rollen:** `ADMIN` (voller Zugriff) und `EDITOR` (Betrieb und Inhalte). **Jede Autorisierung wird serverseitig geprüft** (Server Actions und Route-Handler rufen `requireUser`/`requireAdmin`); die Navigation ist nur Komfort. Der gesamte Bereich `/admin` ist `noindex` und `no-store`.

### Eingaben, Formulare, API

- **Validierung** mit Zod auf Client **und** Server (dieselben Schemas). Datenbankzugriff über Prisma (parametrisiert → SQL-Injection-Schutz); die wenigen Roh-SQL-Stellen nutzen getaggte Templates mit Parametern.
- **XSS:** React escaped Ausgaben; Inhalte aus dem CMS werden über ein eigenes, HTML-freies Textformat gerendert (kein `dangerouslySetInnerHTML` für Nutzerinhalte); JSON-LD wird gegen `</script>`-Einschleusung maskiert. Tracking-/Analytics-IDs werden per Muster geprüft, bevor sie in Skripte gelangen.
- **CSRF:** Server Actions sind durch Next.js (Origin-Prüfung) und `SameSite`-Cookies geschützt; öffentliche POST-Endpunkte prüfen zusätzlich den `Origin`-Header gegen `Host`/`X-Forwarded-Host`.
- **Spam- und Missbrauchsschutz (öffentliche Formulare):** Honeypot-Feld, Zeitprüfung (zu schnell/zu alt), Rate-Limit pro IP (6 pro Stunde, 15 pro Tag je Formular), Duplikatschutz (gleiche Firma + E-Mail innerhalb von 10 Minuten), Größenlimit (30 KB), Begrenzung der Bestätigungs-E-Mails je Empfänger (3 pro Stunde). Bots erhalten eine unauffällige Erfolgsmeldung.
- **E-Mail-Injektion:** Betreff/Adressen werden auf eine Zeile reduziert; Nutzereingaben können keine Vorlagen-Steuerzeichen oder klickbaren Links in E-Mails einschleusen.
- **IP-Adressen** werden nicht im Klartext gespeichert, sondern als gesalzener HMAC-Hash (Schlüssel aus `APP_SECRET`) für Rate-Limits und Missbrauchsabwehr.

### Dateien (Medien-Bibliothek)

- Erkennung **ausschließlich über Magic Bytes** (JPEG, PNG, GIF, WebP, AVIF, PDF); Dateiendung und Browser-MIME werden ignoriert. **SVG und HTML werden nicht angenommen.**
- Maximal 9 MB je Datei; Bilder werden mit `sharp` neu kodiert (Metadaten/EXIF werden dabei nicht übernommen), Pixel-Limit gegen Dekompressionsbomben.
- Gespeichert wird unter **Zufalls-UUID** außerhalb des Webroots (`MEDIA_DIR`); die Auslieferung akzeptiert nur UUID-Namen (Pfad-Traversal ausgeschlossen) mit `nosniff` und restriktiver CSP (`sandbox`).

### Verschlüsselung und Geheimnisse

- SMTP-Passwort und 2FA-Geheimnisse werden mit **AES-256-GCM** verschlüsselt gespeichert; Schlüssel werden per HMAC aus `APP_SECRET` abgeleitet (getrennt pro Zweck). Geheime Werte werden **nie** an den Browser oder in Logs ausgegeben (im Admin erscheint nur „gesetzt“).
- Keine Zugangsdaten im Quelltext; Konfiguration nur über Umgebungsvariablen/`.env` (Rechte 600).
- `APP_SECRET` nach Inbetriebnahme **nicht ändern** und separat sichern.

### HTTP-Sicherheits-Header (`src/proxy.ts`)

| Header | Wert/Zweck |
|---|---|
| `Content-Security-Policy` | `default-src 'self'`; Skripte nur mit Nonce + `strict-dynamic`; `object-src 'none'`; `frame-ancestors 'none'`; `base-uri 'self'`; `form-action 'self'`; `upgrade-insecure-requests`. Google-Domänen (Tag Manager/Analytics/Ads) bzw. Google Maps werden **nur** freigeschaltet, wenn Marketing/Maps in den Einstellungen aktiviert sind. |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` (nur Produktion) |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | Kamera, Mikrofon, Standort, Zahlung, USB deaktiviert |
| `Cross-Origin-Opener-Policy` | `same-origin` |
| `X-Robots-Tag` / `Cache-Control` | `noindex, nofollow` / `no-store` für `/admin` und `/api` |

`X-Powered-By` ist abgeschaltet. Die App-Header sollen nicht zusätzlich im Reverse-Proxy gesetzt werden (Doppelungen vermeiden).

### Rate-Limits (Datenbank, prozessübergreifend)

| Bereich | Limit |
|---|---|
| Login | 15/15 min je IP, 8/15 min je E-Mail, Sperre nach 5 Fehlversuchen |
| 2FA-Eingabe | 6 je 10 min je Sitzung |
| Passwort-Reset | 5/h je IP, 3/h je E-Mail |
| Anfrage- und Kontaktformular | 6/h und 15/Tag je IP |
| Telefonklick-Zähler | 60/h und 200/Tag je IP |
| Bereinigungs-Endpunkt | 30/h je IP |

Hinter einem Proxy muss `TRUST_PROXY=true` gesetzt und `X-Forwarded-For` korrekt weitergereicht werden – und die App darf **nur** über den Proxy erreichbar sein, sonst ist die Client-IP fälschbar.

### Protokollierung

- **Audit-Log** (Admin → Protokolle): Anmeldungen (auch fehlgeschlagene), Passwort-/2FA-Änderungen, Benutzerverwaltung, Datenänderungen mit Benutzer und Zeit. Aufbewahrung konfigurierbar (Standard 365 Tage).
- **Fehlerprotokoll:** unerwartete Fehler (ohne Passwörter/Geheimnisse) in der Datenbank.
- **E-Mail-Protokoll:** Versandstatus je E-Mail (Aufbewahrung konfigurierbar, Standard 90 Tage).

## Datenschutz (technisch)

- Nur notwendige Daten; Pflichtfeld-Einwilligung zum Datenschutzhinweis im Formular wird mit Zeitstempel gespeichert.
- Marketing/Tracking ist **standardmäßig aus** und wird erst nach Einwilligung geladen; ohne aktive Zustimmung werden keine nicht notwendigen Cookies gesetzt.
- Löschfristen (konfigurierbar) werden per Bereinigungsauftrag (`/api/cron/cleanup`, Bearer-`CRON_TOKEN`) umgesetzt; Export, Löschen und Anonymisieren einzelner Kunden im Admin.
- Details und Texte: Impressum/Datenschutzerklärung (Entwürfe, rechtlich prüfen lassen).

## Betriebs-Checkliste

- [ ] HTTPS aktiv, HTTP→HTTPS-Weiterleitung, gültiges Zertifikat (Auto-Erneuerung)
- [ ] `.env` Rechte 600, außerhalb des Document Root bzw. Document Root = `public/`
- [ ] `APP_SECRET` zufällig (≥ 32 Zeichen) und separat gesichert
- [ ] PostgreSQL nur lokal erreichbar (`listen_addresses = 'localhost'`, Port 5432 in der Firewall gesperrt), starkes Datenbankpasswort
- [ ] Firewall (ufw): nur 22 (besser: nur per Schlüssel, ggf. andere IP-Einschränkung), 80, 443
- [ ] SSH: Schlüssel statt Passwort, Root-Login deaktiviert, `fail2ban` installiert
- [ ] Automatische Sicherheitsupdates (`unattended-upgrades`) für Ubuntu
- [ ] Administratoren nutzen **2FA** und starke, einzigartige Passwörter
- [ ] Backups täglich, **externe Kopie**, Restore getestet ([BACKUP-RESTORE.md](BACKUP-RESTORE.md))
- [ ] `npm audit` und Abhängigkeits-Updates regelmäßig ([UPDATE-ROLLBACK.md](UPDATE-ROLLBACK.md))
- [ ] Datenschutz-Bereinigung als Cron-Job aktiv
- [ ] Admin-Zugänge ehemaliger Mitarbeiter deaktiviert
- [ ] SPF/DKIM/DMARC eingerichtet ([SMTP.md](SMTP.md))

## Schwachstellen melden

Sicherheitsrelevante Funde bitte **nicht öffentlich** melden, sondern direkt an den Betreiber/Entwickler (Kontakt über die im Impressum angegebene Adresse bzw. den vereinbarten Kanal). Bitte nennen: betroffene URL/Funktion, Schritte zur Reproduktion, erwartete/tatsächliche Wirkung. Nach der Behebung erfolgt eine Rückmeldung; bitte Schwachstellen bis dahin nicht veröffentlichen und keine fremden Daten einsehen oder verändern.
