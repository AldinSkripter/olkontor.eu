# Inhalte pflegen (CMS)

Alle Texte, Bilder und Listen der Website lassen sich im Admin ändern – **ohne den Quelltext anzufassen**. Standardtexte sind im System hinterlegt; geändert wird nur, was Sie überschreiben.

## Wo wird was gepflegt?

| Bereich im Admin | Inhalt |
|---|---|
| **Inhalte** | Texte der Seiten (Hero, Überschriften, Abschnitte, CTA-Buttons), Navigation, Footer, Hinweisleiste, SEO-Felder je Seite, Impressum/Datenschutz |
| **Medien** | Bibliothek für Bilder und PDFs (Alternativtexte, Löschen, Verwendungsnachweis) |
| **Marke & Branding** | Logo, Favicon, Open-Graph-Bild |
| **Leistungen** | Leistungen, Zielgruppen, Ölarten („Was wir abholen“) |
| **Einsatzgebiete** | Gebiete bestätigen, lokale Landingpages aktivieren und bearbeiten |
| **FAQ** | Fragen und Antworten (Reihenfolge, Veröffentlichung) |
| **SEO** | Titel/Beschreibung/Indexierung aller Seiten im Überblick, 301-Weiterleitungen |
| **Einstellungen** | Firmendaten (Telefon, Adresse, E-Mail, Domain), rechtliche Angaben, Google-Profil, Verifizierungscodes |

## Textformat

Alle Textfelder verwenden ein einfaches, **sicheres** Format (kein HTML):

| Schreibweise | Ergebnis |
|---|---|
| Leerzeile zwischen Absätzen | neuer Absatz |
| `**fett**` | **fett** |
| `- Punkt` (jede Zeile) | Aufzählung |
| `1. Schritt` (jede Zeile) | nummerierte Liste |
| `## Überschrift` / `### Unterüberschrift` | Zwischenüberschriften (nur in Fließtext-Feldern) |
| In Überschriften: `**Wort**` | **goldene Hervorhebung** (z. B. „Ihr Altspeiseöl ist **mehr wert.**“) |

HTML-Tags werden nicht ausgeführt. Links werden über die dafür vorgesehenen Felder gesetzt (z. B. Button-Links, Navigationspunkte).

## Entwurf und Veröffentlichung

Jede Inhaltsgruppe (z. B. „Startseite – Hero“) hat zwei Stände:

- **Entwurf:** wird beim Speichern abgelegt, ist **nicht** öffentlich sichtbar.
- **Veröffentlicht:** der öffentliche Stand.

Ablauf: Text ändern → **Entwurf speichern** → mit **Vorschau** prüfen (aktiviert den Vorschau-Modus: auf der Website sind Entwürfe sichtbar, oben erscheint eine Hinweisleiste; Beenden über „Vorschau beenden“) → **Veröffentlichen**. Mit **Entwurf verwerfen** wird der Entwurf gelöscht; mit **Auf Standard zurücksetzen** werden alle Änderungen der Gruppe entfernt und wieder die mitgelieferten Texte verwendet.

Listen (Leistungen, FAQ, Ölarten, Zielgruppen, Einsatzgebiete) werden direkt gepflegt; dort steuert der Schalter **„Veröffentlicht“** bzw. **„Bestätigt“**, ob ein Eintrag öffentlich erscheint.

Änderungen wirken nach wenigen Sekunden (kurzer Zwischenspeicher).

## Medien

- Erlaubt: JPG, PNG, WebP, AVIF, GIF, PDF (max. 9 MB). Der Dateityp wird am Inhalt erkannt, nicht an der Endung. SVG/HTML werden aus Sicherheitsgründen nicht angenommen.
- Bilder werden automatisch **verkleinert und in WebP-Varianten** (verschiedene Breiten) umgewandelt, Metadaten entfernt.
- **Alternativtext** immer ausfüllen (Barrierefreiheit, SEO): beschreiben, was zu sehen ist, nicht „Bild von …“.
- Löschen entfernt das Medium **auch aus allen Inhalten, die es verwenden** (die Detailseite zeigt die Verwendung vorher an).
- Bildvorschläge: Hero-Foto 4:5, mindestens 1200 px Breite; Open-Graph-Bild 1200 × 630 px; Favicon quadratisch ≥ 512 px.

### Fotos – Rechte und Ehrlichkeit

- Nur Bilder hochladen, für die **Nutzungsrechte** bestehen (eigene Fotos oder lizenziertes Material mit Nachweis).
- **Keine** Stock- oder KI-Bilder als echte Fotos des Unternehmens, der Mitarbeiter oder der Fahrzeuge ausgeben.
- Keine Bilder von Tanklastern, Raffinerien, Tankstellen oder Motoröl (passt nicht zum Geschäftsmodell).
- Personen erkennbar abgebildet? Einwilligung einholen.

## Einsatzgebiete bestätigen und Landingpages

1. *Einsatzgebiete* öffnen. Vorbereitet sind u. a. Lauf, Achern, Bühl, Baden-Baden, Rastatt, Offenburg, Karlsruhe, Stuttgart, Ortenaukreis. Nur **Baden-Württemberg** ist vorab bestätigt.
2. Gebiet **„Bestätigt“** setzen, wenn dort tatsächlich abgeholt wird. Nur bestätigte Gebiete erscheinen auf der Website (Startseite, Einsatzgebiet, Footer).
3. **„Landingpage aktiv“** schaltet `/einsatzgebiet/<ort>` frei. Vorher den Text lesen und anpassen (Überschrift, Einleitung, Haupttext, SEO-Titel/-Beschreibung). Die mitgelieferten Texte sind sachlich und ohne Zahlen/Versprechen gehalten.
4. Nicht bestätigte oder nicht aktivierte Orte liefern eine 404-Seite und stehen nicht in der Sitemap.
5. Keine „Doorway-Seiten“: Jede aktive Seite braucht **eigenen, nützlichen Inhalt**. Nicht dutzende ähnliche Seiten anlegen.

## SEO-Felder

Je Seite: **SEO-Titel** (ideal bis ca. 60 Zeichen), **Meta-Beschreibung** (120–160 Zeichen), **Open-Graph-Bild**, **noindex**. Die Übersicht *SEO* zeigt Längen und Lücken. Weiterleitungen (301/302) legen Sie unter *SEO → Weiterleitungen* an, z. B. wenn sich eine URL ändert.

## Rechtstexte

Impressum und Datenschutzerklärung werden aus den Einstellungen **vorgeneriert** (Entwürfe, mit gut sichtbaren Markierungen für fehlende Pflichtangaben). Sie können unter *Inhalte → Impressum/Datenschutz* durch eigenen Text ersetzt werden. **Rechtlich prüfen lassen**, bevor die Seite veröffentlicht wird.

## Platzhalter und Konsistenz

Firmendaten (Telefon, Adresse, E-Mail) niemals in Fließtexte hartkodieren, sondern über *Einstellungen* pflegen – so bleiben Footer, Kontaktseite, Impressum, E-Mails und Angebote einheitlich.
