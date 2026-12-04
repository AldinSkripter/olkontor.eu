# Vor dem Livegang

Die Software ist produktionsfähig, aber **geschäftliche und rechtliche Angaben fehlen bewusst** – sie dürfen nicht erfunden werden. Diese Liste fasst zusammen, was der Inhaber bestätigen und was technisch erledigt werden muss. Im Admin spiegelt *Einrichtung* denselben Stand.

## A. Angaben und Entscheidungen des Inhabers

| # | Angabe | Wo eintragen | Hinweis |
|---|---|---|---|
| 1 | **Name des Inhabers / Vertretungsberechtigten** | Einstellungen → Rechtliche Angaben | Pflicht im Impressum, auf Angeboten |
| 2 | **Geschäftliche E-Mail-Adresse** | Einstellungen → Unternehmen | Pflicht im Impressum; Absender/Kontakt |
| 3 | **Domain** | Umgebungsvariable `SITE_URL` oder Einstellungen → Unternehmen | für Canonical, Sitemap, Open Graph, E-Mail-Links |
| 4 | **Rechtsform**, **USt-IdNr. / Steuernummer** oder Kleinunternehmer-Status, ggf. **Handelsregister** | Einstellungen → Rechtliche Angaben | nichts erfinden; nur angeben, was vorhanden ist |
| 5 | Verantwortlicher für Inhalte (§ 18 MStV), falls abweichend | Einstellungen → Rechtliche Angaben | |
| 6 | Behördliche **Zulassungen/Erlaubnisse** (nur falls vorhanden) | Einstellungen → Rechtliche Angaben | keine Zertifikate vortäuschen |
| 7 | **Hosting-Anbieter** (Name/Anschrift) | Einstellungen → Rechtliche Angaben | für die Datenschutzerklärung |
| 8 | **Stimmen Impressum und Datenschutzerklärung?** | Inhalte → Impressum / Datenschutz | Entwürfe **rechtlich prüfen lassen**; dann in der Checkliste bestätigen |
| 9 | **Einsatzgebiete** (Städte/Regionen) | Einsatzgebiete | nur wirklich bediente Gebiete bestätigen; dann ggf. Landingpages freigeben |
| 10 | **Angenommene Ölarten** | Leistungen → Ölarten | Liste prüfen/anpassen |
| 11 | **Mindestabholmenge** | FAQ (Antwort) + Einrichtung | aktuell steht „individuell vereinbart“ |
| 12 | **Ankaufskonditionen / Preisfindung** | FAQ + Einrichtung | |
| 13 | **Zahlungsart** (Überweisung, bar, Gutschrift) | Einrichtung (Notiz) | |
| 14 | **Behälter/Fässer**: Werden sie gestellt? Bedingungen fürs Aufstellen | FAQ + Einrichtung | aktuell neutral formuliert |
| 15 | **Erreichbarkeit/Öffnungszeiten** | Einstellungen → Unternehmen | leer lassen ist zulässig; Adresse wird nicht als Besucher-Standort dargestellt |
| 16 | **Angebotserstellung kostenlos?** | Einstellungen → Unternehmen | nur bei Bestätigung aktivieren; steuert „Kostenloses“ vs. „Unverbindliches“ Angebot |
| 17 | **Echte Firmenfotos** | Medien + Inhalte (Hero-Foto) | bis dahin Illustration; keine Stock-Fotos als echt |
| 18 | **Google Business Profile** (Service Area Business) | Einstellungen → Lokales SEO | siehe [GOOGLE-BUSINESS-PROFILE.md](GOOGLE-BUSINESS-PROFILE.md) |
| 19 | **Tracking-Entscheidung** (aus lassen oder konfigurieren) | Marketing | siehe [GOOGLE-ADS.md](GOOGLE-ADS.md) |
| 20 | Löschfristen (Anfragen, Nachrichten, Protokolle) | Einstellungen → Datenschutz & Aufbewahrung | Standardwerte prüfen |

## B. Technik (benötigt Serverzugang)

| # | Aufgabe | Anleitung |
|---|---|---|
| 1 | Domain, DNS (A/AAAA), Plesk-Abonnement | [DEPLOYMENT-PLESK.md](DEPLOYMENT-PLESK.md) §1 |
| 2 | Node.js ≥ 20.9 (empfohlen 22), PostgreSQL, Datenbank/Benutzer, UTF8 | §2–3, [DATABASE.md](DATABASE.md) |
| 3 | Code übertragen, `npm ci`, `.env` (APP_SECRET!), Migrationen, Seed, **Administrator anlegen**, Build | §4–9 |
| 4 | Node.js-App in Plesk (Startdatei `server.js`, Document Root `public`) | §10 |
| 5 | **SSL (Let's Encrypt)**, HTTPS-Weiterleitung | §11 |
| 6 | Backup-Job + externe Kopie + **Restore-Test** | [BACKUP-RESTORE.md](BACKUP-RESTORE.md) |
| 7 | Cron für Datenschutz-Bereinigung (`CRON_TOKEN`) | §13 |
| 8 | Firewall, SSH-Härtung, Updates | [SECURITY.md](SECURITY.md) |

## C. Benötigt echte Zugangsdaten

- **SMTP** (Host, Port, Benutzer, Passwort, Absender-/Empfängeradresse): ohne sie keine Bestätigungs-/Benachrichtigungs-E-Mails, **kein Versand von Angeboten**, kein Passwort-Reset per E-Mail. Anfragen werden dennoch gespeichert. → [SMTP.md](SMTP.md). SPF/DKIM/DMARC einrichten.
- **Google-Konten** (Search Console, Business Profile, Ads, ggf. Tag Manager/Analytics): nur der Inhaber kann diese verifizieren/verknüpfen.

## D. Abnahme-Tests nach dem Deployment

- [ ] `https://<domain>/api/health` → `status: ok`, `db: true`
- [ ] Startseite und alle Menü-/Footer-Links laden; Mobil (320–430 px) und Desktop geprüft
- [ ] **Testanfrage** über `/angebot-anfordern` und `/altspeiseoel-verkaufen`: Erfolgsmeldung, Eintrag im Admin (Anfrage + Kunde), E-Mail an Administrator **und** Bestätigung an den Absender; danach Testdaten löschen
- [ ] Kontaktformular getestet
- [ ] Telefonlink startet Anruf (+49 160 8140656)
- [ ] Login/Logout, 2FA aktiviert, Passwort-Reset-Mail funktioniert
- [ ] Angebot als Entwurf → PDF ansehen → Test-Versand an eigene Adresse
- [ ] Abholung anlegen, Kalender, CSV-Export
- [ ] `https://<domain>/sitemap.xml` und `/robots.txt` korrekt (Admin/API ausgeschlossen); nur bestätigte Landingpages enthalten
- [ ] Impressum/Datenschutz zeigen **keine** Platzhalter-Markierungen mehr
- [ ] Cookie-Hinweis: ohne Zustimmung keine externen Anfragen (Netzwerk-Tab)
- [ ] Security-Header vorhanden (z. B. <https://securityheaders.com>), SSL-Test (SSL Labs)
- [ ] Lighthouse (mobil + Desktop) gemessen und dokumentiert
- [ ] Backup lief, Restore-Probe erfolgreich
- [ ] Search Console/Bing: Sitemap eingereicht; Google-Profil verifiziert

## E. Nach dem Livegang

- Erste Wochen: Anfragen und E-Mail-Protokoll täglich prüfen, Spam-Quote beobachten.
- Monatlich: Updates ([UPDATE-ROLLBACK.md](UPDATE-ROLLBACK.md)), Backup-Kontrolle, Audit-Log sichten.
- Quartalsweise: Restore-Test, Abhängigkeits-Audit, Inhalte und Einsatzgebiete aktualisieren.
