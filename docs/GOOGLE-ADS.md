# Google Ads und Conversion-Tracking

Die Website ist für zukünftige Google-Ads-Kampagnen vorbereitet. **Alle Tracking-Funktionen sind standardmäßig ausgeschaltet** und werden erst nach Konfiguration **und** Einwilligung der Besucher aktiv. Diese Anleitung verspricht keine Kampagnenergebnisse – Reichweite, Kosten und Anfragen hängen von Budget, Wettbewerb und Gebot ab.

## 1. Landingpage

`/altspeiseoel-verkaufen` ist die conversion-orientierte Seite („Gebrauchtes Speiseöl verkaufen – individuelles Angebot anfordern“) mit Nutzenargumenten, Zielgruppen, Ablauf, **Anfrageformular**, Telefon, FAQ und Abschluss-CTA. Als Ziel-URL der Anzeigen verwenden:

```
https://beispiel.de/altspeiseoel-verkaufen?utm_source=google&utm_medium=cpc&utm_campaign={campaignid}&utm_term={keyword}&utm_content={creative}
```

In Google Ads am besten als **Tracking-Vorlage** auf Kontoebene: `{lpurl}?utm_source=google&utm_medium=cpc&utm_campaign={campaignid}&utm_term={keyword}&utm_content={creative}`.

Die Seite ist inhaltlich ehrlich zu halten: kein „kostenlos“, solange die kostenlose Angebotserstellung nicht im Admin bestätigt ist (*Einstellungen → Unternehmen*), keine Preise, keine Garantien, die der Inhaber nicht bestätigt hat.

## 2. Herkunft der Anfragen (ohne Einwilligung)

Jede Anfrage erhält eine **Herkunft**:

- aus den UTM-Parametern **der aufgerufenen URL** (nur wenn das Formular auf der Seite mit den Parametern abgesendet wird),
- dem Referrer (nur der Host, z. B. `google.com`) und
- dem Hinweis, ob der URL-Parameter `gclid` vorhanden war (der Wert selbst wird **nicht** gespeichert).

Daraus wird `Google Ads`, `Organische Suche`, `Direkt`, `Verweis (Referral)`, `Soziale Netzwerke` oder `Sonstige` abgeleitet. Ein Speichern von Kennungen im Browser findet dafür **nicht** statt, solange keine Einwilligung vorliegt. Mit Statistik-Einwilligung kann die erste Herkunft einer Sitzung zusätzlich im `sessionStorage` gemerkt werden, damit die Zuordnung auch nach einem Seitenwechsel erhalten bleibt.

Auswertung: *Admin → Marketing* (Anfragen nach Herkunft, Kampagnen/UTM, anonym gezählte Ereignisse) und *Dashboard* (Quellen). Es werden nur reale Daten angezeigt.

## 3. Tracking aktivieren (nur mit Einwilligung)

*Admin → Marketing* (bzw. *Einstellungen → Marketing & Tracking*):

1. **„Marketing- und Tracking-Funktionen aktivieren“** einschalten.
2. IDs eintragen (alle optional; werden formal geprüft):
   - **Google Tag Manager** Container-ID `GTM-XXXXXXX`
   - **Google Analytics 4** Mess-ID `G-XXXXXXXXXX`
   - **Google Ads** Conversion-ID `AW-XXXXXXXXX` sowie die **Conversion-Labels** für „Formular gesendet“ und „Telefonklick“
3. Speichern. Der **Cookie-Hinweis** erscheint mit den Kategorien *Statistik* (GTM/GA4), *Marketing* (Google Ads) und *Externe Medien* (Google Maps). „Alles akzeptieren“ und „Nur notwendige“ sind gleichwertig, Einstellungen jederzeit änderbar (Link „Cookie-Einstellungen“ im Footer).
4. **Ohne Einwilligung werden keine Google-Skripte geladen** und keine nicht notwendigen Cookies gesetzt. Die Content-Security-Policy erlaubt Google-Domänen ohnehin nur bei aktiviertem Marketing.
5. **Datenschutzerklärung anpassen:** Aktivierte Dienste werden im Entwurf unter „Analyse/Marketing“ berücksichtigt – Text rechtlich prüfen lassen (Auftragsverarbeitung/Verträge mit Google, Drittlandübermittlung, Widerruf).

### Conversions in Google Ads anlegen

1. *Ziele → Conversions → Neue Conversion-Aktion → Website*.
2. **Formular gesendet** (Kategorie „Lead senden“) und **Telefonklick** (Kategorie „Anruf-Lead“ / „Klick auf Telefonnummer“) anlegen. Die angezeigten **Conversion-ID** (`AW-…`) und **Label** in den Admin übernehmen.
3. Die Website löst die Ereignisse `form_submit` (nach erfolgreichem Absenden) und `phone_click` (Klick auf Telefonnummer) aus – nur bei vorliegender Einwilligung (GTM-/GA4-Ereignisse mit der Kategorie *Statistik*, Google-Ads-Conversions mit der Kategorie *Marketing*). Zusätzlich zählt das System beide Ereignisse **anonym** intern (ohne Cookie/Kennung) für die Admin-Statistik.
4. Test: Google Tag Assistant bzw. *Tag-Diagnose*; erst nach Zustimmung im Cookie-Hinweis feuern die Tags.

Alternativ über GTM: Container-ID eintragen und Tags/Trigger dort anlegen (dataLayer-Ereignisse `form_submit`/`phone_click`).

## 4. Vorschlag für Kampagnenstruktur und Keywords

Nur Anregung – bitte an Budget und tatsächliche Einsatzgebiete anpassen (nur bestätigte Gebiete bewerben!):

**Anzeigengruppe „Ankauf allgemein“**
- Altspeiseöl Ankauf · Altspeiseöl verkaufen · gebrauchtes Speiseöl verkaufen · Altfett verkaufen · Frittieröl verkaufen · Frittieröl Ankauf

**Anzeigengruppe „Abholung“**
- Altspeiseöl Abholung · Frittieröl Abholung · Speiseöl Abholung Restaurant · Altspeiseöl Gastronomie · Speiseöl Recycling Gastronomie

**Anzeigengruppe „Region Baden-Württemberg“** (Gebietsausrichtung statt Ort im Keyword, wenn möglich)
- Altspeiseöl Ankauf Baden-Württemberg

**Lokale Gruppen (nur für bestätigte Orte)**
- Altfett Abholung Stuttgart · Altspeisefett Ankauf Karlsruhe · Altspeiseöl Ankauf Achern · Altspeiseöl Abholung Offenburg · Altspeiseöl Ankauf Baden-Baden · Altspeiseöl Abholung Bühl · Altspeiseöl Ankauf Ortenaukreis · Altfett Abholung Rastatt

Empfehlungen:

- Passende Übereinstimmungen „genau“/„Wortgruppe“ zuerst; **ausschließende Keywords** (negativ): *Motoröl, Altöl Auto, Heizöl, Kaufen Frittieröl, Speiseöl kaufen, Rezept, gratis, Ölwechsel, privat, Entsorgung kostenlos* (je nach Geschäftsmodell prüfen).
- **Standortausrichtung:** Nur Gebiete, in denen tatsächlich abgeholt wird; „Präsenz“ statt „Interesse“ wählen.
- **Anzeigentexte:** sachlich („Altspeiseöl verkaufen – individuelles Angebot“, „Abholung nach Terminvereinbarung“, „Für Gastronomie und Gewerbe“). Keine unbelegten Superlative, keine Preis-/Zeitversprechen, die nicht bestätigt sind. „Kostenlos“ nur, wenn bestätigt.
- **Telefonerweiterung:** +49 160 8140656 (nur diese Nummer).
- Anzeigenzeitplan nach tatsächlicher Erreichbarkeit.

## 5. Rechtliches (Kurzüberblick, keine Rechtsberatung)

- Einwilligung nach TDDDG/DSGVO vor Setzen nicht notwendiger Cookies bzw. Laden von Google-Skripten (umgesetzt).
- Datenschutzerklärung und ggf. Auftragsverarbeitungsvertrag mit Google prüfen lassen.
- Werbeaussagen müssen wahr und belegbar sein (UWG).
- Keine automatisierte Massenwerbung per E-Mail – das CRM versendet nur einzelne, bewusst ausgelöste Nachrichten.

## Checkliste vor dem Start einer Kampagne

- [ ] Einsatzgebiete bestätigt, Anzeigen nur dort ausgespielt
- [ ] „Angebot kostenlos?“ im Admin korrekt gesetzt
- [ ] SMTP funktioniert, Test-Anfrage über `/altspeiseoel-verkaufen` ist im Admin und per E-Mail angekommen
- [ ] Marketing aktiviert, IDs/Labels eingetragen, Datenschutzerklärung geprüft
- [ ] Cookie-Hinweis getestet (ohne Zustimmung keine Google-Anfragen im Netzwerk-Tab)
- [ ] Conversion-Test mit Zustimmung erfolgreich
- [ ] Telefon wird erreicht
