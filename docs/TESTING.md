# Tests

Dieses Dokument beschreibt die vorhandenen Tests und wie man sie ausführt. Die **Ergebnisse** des jeweils letzten Laufs stehen im Abschnitt „Testbericht“ am Ende (wird nach den Läufen gepflegt).

## Übersicht

| Ebene | Werkzeug | Ort | Voraussetzung |
|---|---|---|---|
| Statische Prüfung | TypeScript (`tsc`), ESLint | gesamtes Projekt | – |
| Unit-Tests | Vitest | `tests/unit/` | – (reine Logik) |
| Integrationstests | Vitest | `tests/integration/` | PostgreSQL-Datenbank (`DATABASE_URL`), migriert |
| End-to-End | Playwright (Chromium) | `tests/e2e/` | laufender Server (`E2E_BASE_URL`, Standard `http://localhost:3000`), Datenbank, Test-Administrator |
| Produktions-Build | `npm run build` | – | Webpack prüft zusätzlich Typen. Für Metadaten beim Rendern muss die konfigurierte Datenbank erreichbar und migriert sein. |

Die Unit-Tests decken u. a. ab: Validierung der Formulare, Herkunftsklassifikation (UTM/Referrer), CMS-Inhaltslogik und Entwurf/Veröffentlichung, Medien-Dateierkennung, Weiterleitungen, Sitemap/Einsatzgebiete-Inhalte, Consent-Logik, rechtliche Textgeneratoren (Impressum/Datenschutz), E-Mail-Rendering (inkl. Injektionsschutz), CSV-Import/-Export, Dashboard-Berechnungen, Abholungs-/Angebotslogik, Angebots-PDF, Sicherheitsbausteine (Passwortregeln, Verschlüsselung, Rate-Limit-Hilfen).

## Ausführen

```bash
npm run typecheck          # TypeScript ohne Emission
npm run lint               # ESLint
npm test                   # Vitest (Unit + Integration)
npm run test:e2e           # Playwright gegen laufenden Server
```

### Datenbank für Integrations- und E2E-Tests

Nie gegen die Produktionsdatenbank testen. Lokal:

```bash
npm run db:dev                       # separates Terminal: eingebettetes PostgreSQL (Port 54329)
npm run db:migrate && npm run db:seed
```

Alternativ eine eigene Test-Datenbank (z. B. `oelkontor_test`) anlegen und `DATABASE_URL` darauf setzen.

### E2E

```bash
npx playwright install chromium      # einmalig
npm run dev                          # oder: npm run build && npm run start
# Test-Administrator (nur lokal), z. B.:
ADMIN_PASSWORD='…' npm run admin:create -- --email=admin@test.local --name="Test Admin"
E2E_BASE_URL=http://localhost:3000 npm run test:e2e
```

Hinweise: Die E2E-Tests senden echte Formulare an den Server. Für den E-Mail-Versand kann der Test-Server eine SMTP-Attrappe nutzen (`tests/e2e/smtp-mock.ts`); ohne SMTP-Konfiguration wird der Versand protokolliert und als fehlgeschlagen markiert, die Anfrage bleibt gespeichert.

### Backup/Restore prüfen

`npm run backup` und `npm run restore -- --dry-run` (siehe [BACKUP-RESTORE.md](BACKUP-RESTORE.md)); die vollständige Probe-Wiederherstellung in eine Test-Datenbank steht dort im Abschnitt „Restore regelmäßig testen“.

### Responsives Verhalten und Barrierefreiheit

Hilfsskripte für manuelle Sichtprüfung (nicht Teil von `npm test`):

```bash
node scripts/dev/shots.mjs / 320,375,390,430,768,1024,1280,1440,1920 --full     # Screenshots + Prüfung auf horizontalen Overflow
node scripts/dev/adminshot.mjs /admin 1440,390                                  # Admin (benötigt Test-Login)
```

Manuell zusätzlich prüfen: Tastaturbedienung (Tab-Reihenfolge, sichtbarer Fokus), Mobilmenü (Öffnen/Schließen, Escape, Scroll-Sperre), Formular auf 320 px, Screenreader-Stichprobe, Kontraste, `prefers-reduced-motion`. Lighthouse: Chrome DevTools → Lighthouse auf der Produktionsinstanz (Ziele: Performance/Accessibility/Best Practices/SEO ≥ 95 – **Ziele, keine garantierten Werte**; nur tatsächlich gemessene Werte berichten).

## Testbericht

Letzter vollständiger Lauf: 04.12.2026, Windows 11, Node 24, PostgreSQL 19 (eingebettet, nur Entwicklung), Produktions-Build (`npm run build` + `node server.js`).

| Prüfung | Ergebnis |
|---|---|
| `npm run typecheck` (App + Tests/Skripte) | fehlerfrei |
| `npm run lint` | 0 Fehler, 1 Hinweis in einem Entwicklungsskript |
| `npm test` (Vitest: Unit + Integration gegen echte DB) | 21 Dateien, **248 Tests bestanden** |
| `npm run build` | erfolgreich (alle Routen dynamisch, Proxy aktiv) |
| `npx playwright test tests/e2e/site.spec.ts` | **35 von 35 bestanden** |
| Responsive-Prüfung | 20 öffentliche Seiten × 9 Breiten (320, 375, 390, 430, 768, 1024, 1280, 1440, 1920 px): kein horizontaler Überlauf |
| Barrierefreiheit (axe, WCAG 2.2 A/AA) | 6 Kernseiten ohne Verstöße; Lighthouse Accessibility 100 |
| Lighthouse Startseite **Desktop** | Performance 100 · Accessibility 100 · Best Practices 100 · SEO 100 |
| Lighthouse Startseite **Mobil** (simulierte Drosselung) | Performance **94** (LCP 3,0 s, CLS 0, TBT 70 ms) · Accessibility 100 · Best Practices 100 · SEO 100 |
| Backup/Restore-Probe | bestanden (27 Tabellen, alle Zeilenzahlen und Medien stimmen mit dem Manifest überein) |
| Wartungsmodus (`scripts/dev/maint-full.mjs`, über die echte Admin-Oberfläche) | 20 Seiten inkl. 404 liefern 503 mit Wartungsseite, gefälschte Sitzungs-Cookies helfen nicht, Formular-APIs 503; Impressum, Datenschutz und Admin-Login bleiben erreichbar; angemeldete Admins sehen die echte Website; nach dem Ausschalten wieder 200 |
| Admin-Funktionstests (CRM, Abholungen/Angebote inkl. PDF, CMS/Medien, Einstellungen/SMTP, 2FA, Bereinigung) | durchgespielt im Browser (1440 und 390 px) |

**Nicht getestet (erfordert Zielumgebung):** Lauf unter Ubuntu mit Plesk/nginx (`deploy/install.sh`), echter SMTP-Versand an externe Postfächer, Let's-Encrypt-Ausstellung, geordnetes Herunterfahren per SIGTERM. Siehe `docs/PRE-LAUNCH-CHECKLIST.md`.
