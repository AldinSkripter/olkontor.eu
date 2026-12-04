# Öl-Kontor – Brand Guidelines

Version 1.0 · Sprache der Marke: Deutsch · Die Logo-Dateien liegen in `public/brand/` (erzeugt mit `npm run brand`). Eine bebilderte Fassung dieser Richtlinien: `public/brand/guidelines.html` (im Browser unter `/brand/guidelines.html`).

---

## 1. Markenkern

**Öl-Kontor** kauft gebrauchte Speiseöle und pflanzliche Fette von Gastronomie und Gewerbe an und holt sie nach Terminvereinbarung ab – regional, persönlich, verlässlich. Das Wort *Kontor* steht für den Handel: ein Ort, an dem Werte bewertet und vereinbart werden.

| | |
|---|---|
| **Positionierung** | Der verlässliche, bodenständige Partner für den Ankauf von Altspeiseöl – kein Industriekonzern, keine Raffinerie |
| **Slogan** | „Wert aus jedem Tropfen.“ |
| **Werte** | Verlässlichkeit · Transparenz · persönliche Absprache · Sorgfalt im Umgang mit Ressourcen |
| **Charakter** | ruhig, seriös, handwerklich-präzise; hochwertig, aber nicht luxuriös |

Die Marke verwendet **kein Grün** (kein „Öko-Template“). Goldene und jantarne Töne stehen für das Öl und seinen Wert, Anthrazit für Ernsthaftigkeit, Elfenbein für Klarheit.

## 2. Logo

### 2.1 Konstruktion

Das Symbol ist ein **„Ö“**, aufgebaut aus drei Elementen:

1. **Goldene Scheibe** – der Ölfilm bzw. das Fass von oben gesehen; zugleich der Buchstabe „O“.
2. **Tropfenförmige Punze** – der Innenraum des „O“ ist als Öltropfen ausgespart (Negativraum, durchsichtig).
3. **Zwei Umlautpunkte** – die Pünktchen des „Ö“ sind zwei Tropfen.

Eine **Deep-Amber-Sichel** unten rechts gibt der Scheibe Tiefe (flach, ohne Verlauf). In einfarbigen Varianten entfällt die Sichel.

Die **Wortmarke** „ÖL-KONTOR“ steht in Versalien in *Hanken Grotesk ExtraBold* (als Vektorpfad, +70 ‰ Laufweite). Der Bindestrich ist ein **goldener Balken**. Der Slogan steht darunter in Hanken Grotesk SemiBold, Versalien, weite Laufweite („WERT AUS JEDEM TROPFEN“).

Geometrie (Zeichenfläche 64 × 66, Symbolhöhe 59,3 Einheiten): Scheibe r = 24 um (32 | 40); Punze: Spitze (32 | 23), Kreis r = 12 um (32 | 44,5); Punkte r = 3,7 bei (24 | 8,4) und (40 | 8,4). Quelle: `src/components/brand/geometry.ts`.

### 2.2 Varianten und Dateien

| Variante | Einsatz | Dateien (`public/brand/`) |
|---|---|---|
| **Primary** (Symbol + Wortmarke + Slogan) | Standard für Print, Dokumente, Fahrzeuge | `logo-primary.svg` / `.png`, `logo-primary-dark.svg` / `.png` |
| **Horizontal** (ohne Slogan) | Header, E-Mail, kleine Flächen | `logo-horizontal.svg` / `.png`, `logo-horizontal-dark.svg` / `.png` |
| **Vertical** | Quadratische/hohe Flächen, Schilder, Etiketten | `logo-vertical.svg` / `.png`, `logo-vertical-dark.svg` / `.png` |
| **Brand Symbol** | Profilbilder, Favicon, Stempel, Siegel | `symbol.svg` / `.png`, `symbol-dark.svg` |
| **Wordmark** | Platzsparend, wenn das Symbol separat steht | `wordmark.svg` / `.png`, `wordmark-dark.svg` |
| **Monochrom** | Ein-Farb-Druck, Stempel, Gravur, Folie | `logo-mono-black.svg` / `.png`, `logo-mono-white.svg` / `.png`, `logo-vertical-mono-black.svg`, `logo-vertical-mono-white.svg`, `symbol-mono-black.svg`, `symbol-mono-white.svg` |
| **Hell/Dunkel** | Hell = für **helle** Hintergründe (dunkle Schrift); Dunkel = für **dunkle** Hintergründe (helle Schrift) | Dateien mit/ohne Zusatz `-dark` |

Weitere Dateien: `favicon.svg`, `favicon.ico`, `favicon-32.png`, `apple-touch-icon.png` (180 px), `android-chrome-192.png`, `android-chrome-512.png`, `maskable-512.png`, `social-profile.png` (1024 px), `og-image.png` / `.svg` (1200 × 630), `logo-email.png` / `logo-email-dark.png` (E-Mail-Signatur). Alle PNG-Logos haben **transparenten Hintergrund** (außer App-Icons, Social-Profilbild und OG-Bild mit Anthrazit-Fläche).

### 2.3 Schutzzone

Rund um das Logo bleibt freier Raum mit der Breite **x = Durchmesser eines Umlautpunkts** (≈ 12,5 % der Symbolhöhe). Mindestens 2 x Abstand zu Kanten, Bildern und anderen Logos; für Druck-/Anschnittränder zusätzlich nach Vorgabe.

### 2.4 Mindestgrößen

| Variante | Digital | Print |
|---|---|---|
| Symbol | 16 px Höhe | 5 mm Höhe |
| Horizontal / Primary | 120 px Breite | 30 mm Breite |
| Vertical | 64 px Breite | 18 mm Breite |

Unter diesen Größen nur das Symbol verwenden (Favicon-Variante auf Anthrazit-Fläche).

### 2.5 Verbote

- **Keine Verzerrung** (nur proportional skalieren), **keine Drehung**.
- **Keine Schatten, Leuchteffekte, Verläufe, Prägungen, Konturen**.
- **Keine Farbänderung** außerhalb der Varianten; **kein Grün**.
- Symbol und Wortmarke nicht neu anordnen, Abstände nicht ändern, Schrift nicht ersetzen.
- Nicht auf unruhigen Fotos platzieren; auf Fotos nur mit ausreichend ruhiger, kontrastreicher Fläche.
- **Hell/Dunkel-Variante nicht verwechseln:** helles Logo nicht auf Weiß, dunkles nicht auf Anthrazit.
- Das Logo nicht in Fließtext als Buchstaben-Ersatz verwenden.

## 3. Farben

| Name | Hex | RGB | CMYK (Richtwert*) | Einsatz |
|---|---|---|---|---|
| **Primary Oil Gold** | `#D4A017` | 212 · 160 · 23 | 0 · 25 · 89 · 17 | Marke, Buttons, Akzente, Flächen |
| **Deep Amber** | `#B87A16` | 184 · 122 · 22 | 0 · 34 · 88 · 28 | Tiefe/Sichel, Hover, Grafikelemente |
| **Light Oil Gold** | `#F2CC60` | 242 · 204 · 96 | 0 · 16 · 60 · 5 | Akzente **auf dunklem** Grund (Text, Slogan) |
| **Premium Black** | `#191919` | 25 · 25 · 25 | 0 · 0 · 0 · 90 | Haupttext, Header/Footer-Flächen |
| **Anthracite** | `#292929` | 41 · 41 · 41 | 0 · 0 · 0 · 84 | Flächen, Karten auf Dunkel |
| **Warm Ivory** | `#FAF7EF` | 250 · 247 · 239 | 0 · 1 · 4 · 2 | Seitenhintergrund, Papier |
| **Pure White** | `#FFFFFF` | 255 · 255 · 255 | 0 · 0 · 0 · 0 | Karten, Formulare |
| **Secondary Text** | `#66635D` | 102 · 99 · 93 | 0 · 3 · 9 · 60 | Nebentext, Hinweise |
| **Amber Ink** (ergänzt) | `#8A5A09` | 138 · 90 · 9 | 0 · 35 · 93 · 46 | **Goldener Text auf hellem Grund** (kontraststark) |

\* CMYK-Werte sind einfache Umrechnungen. Für Drucksachen das Farbprofil der Druckerei verwenden und die Farbe per **Andruck/Farbfächer** abstimmen (Pantone-Zuordnung erst nach Abgleich festlegen, nicht schätzen).

**Verhältnis:** ca. 60 % Elfenbein/Weiß, 25 % Anthrazit/Schwarz, 15 % Gold/Amber. Gold sparsam – das Unternehmen soll nicht wie Goldschmied, Casino oder Parfümerie wirken.

### Kontraste (WCAG 2.2, berechnet mit `scripts/brand-contrast.mjs`)

| Vordergrund | Hintergrund | Verhältnis | Stufe |
|---|---|---|---|
| Primary Oil Gold | Premium Black | 7,40 : 1 | AAA |
| Primary Oil Gold | Anthracite | 6,12 : 1 | AA |
| Primary Oil Gold | Pure White | 2,38 : 1 | **nicht bestanden** |
| Primary Oil Gold | Warm Ivory | 2,22 : 1 | **nicht bestanden** |
| Light Oil Gold | Premium Black | 11,37 : 1 | AAA |
| Light Oil Gold | Anthracite | 9,41 : 1 | AAA |
| Deep Amber | Pure White | 3,60 : 1 | nur großer Text/UI (AA) |
| Deep Amber | Warm Ivory | 3,36 : 1 | nur großer Text/UI (AA) |
| **Amber Ink** | Pure White | 5,92 : 1 | AA |
| **Amber Ink** | Warm Ivory | 5,53 : 1 | AA |
| Premium Black | Warm Ivory | 16,42 : 1 | AAA |
| Premium Black | Pure White | 17,58 : 1 | AAA |
| Warm Ivory | Premium Black | 16,42 : 1 | AAA |
| Warm Ivory | Anthracite | 13,59 : 1 | AAA |
| Secondary Text | Warm Ivory | 5,59 : 1 | AA |
| Secondary Text | Pure White | 5,99 : 1 | AA |

**Regeln:** Gold (`#D4A017`) **niemals für kleinen Text auf hellem Grund** – dort Amber Ink oder Schwarz. Gold als Fläche ist mit **schwarzem** Text zu verwenden (7,4 : 1). Auf dunklem Grund sind Gold und Light Oil Gold für Text zulässig.

## 4. Typografie

| Rolle | Schrift | Schnitt | Hinweise |
|---|---|---|---|
| **Überschriften** | Bricolage Grotesque | Bold 700, Laufweite −2 %, Zeilenhöhe 1,08 | Große, präzise Titel; Hervorhebung durch Gold (auf Dunkel) bzw. Amber (auf Hell, nur große Schrift) |
| **Fließtext / UI** | Hanken Grotesk | Regular 400, SemiBold 600/Bold 700 für Betonung | 17 px, Zeilenhöhe 1,65 |
| **Wortmarke / Slogan im Logo** | Hanken Grotesk | ExtraBold 800 / SemiBold 600 | nur als Vektor im Logo |
| **Ersatz** (wenn Schriften fehlen, z. B. E-Mail) | Segoe UI, Helvetica, Arial | | |

Beide Schriften: SIL Open Font License 1.1, lokal gehostet. Textblöcke linksbündig, keine Blocksatz- oder Versal-Fließtexte.

Typografische Skala (Web): H1 `clamp(2.4rem, 5.6vw, 4.6rem)`, H2 `clamp(2rem, 4.2vw, 3.5rem)`, H3 1,25–1,5 rem, Fließtext 1,0625 rem, Eyebrow 0,8125 rem Versalien, Laufweite 0,14 em.

## 5. Bildsprache

**Ja:** Gastronomische Küchen, Fritteusen, Sammelbehälter und Fässer, saubere Lagerung, Abholung im Betrieb, Hände bei der Arbeit, ruhiges Licht, warme Töne passend zur Palette, echte Fotos des Unternehmens. Illustrationen: flächig, geometrisch, reduziert (Fass, Kanister, Tropfen, Ringe).

**Nein:** Tank-LKW, Sattelzüge, Raffinerien, Ölplattformen, Tankstellen, Motoröl, riesige Industriehallen, Fotos, die frisches Speiseöl als Verkaufsprodukt inszenieren, generische grüne Blätter/Öko-Symbolik, unechte Fotos von Mitarbeitern oder Fahrzeugen. Stock-Material nie als „echt“ ausgeben. Nur Bilder mit nachgewiesenen Nutzungsrechten.

## 6. Tonalität

Sachlich, freundlich, direkt; „Sie“-Ansprache. Kurze Sätze, konkrete Aussagen.

- **Ja:** „Konditionen vereinbaren wir individuell mit Ihnen.“ · „Die Anfrage ist unverbindlich.“ · „Wir melden uns bei Ihnen.“
- **Nein:** erfundene Zahlen und Referenzen, Superlative („bester Preis“), unbelegte Zusagen („innerhalb von 24 Stunden“), Preisversprechen, Dramatisierung, Anglizismen ohne Not.

Der Slogan „Wert aus jedem Tropfen.“ steht höchstens einmal je Fläche und immer mit Punkt (außer in Versalien-Logo-Variante).

## 7. Anwendungen

| Anwendung | Vorgabe |
|---|---|
| **Website** | Header: dunkel (Anthrazit/Schwarz) mit `logo-horizontal-dark`; Footer: `logo-primary-dark`; CTA-Buttons Gold mit schwarzem Text; Karten flach, Ecken max. 4 px |
| **Visitenkarte** (85 × 55 mm) | Vorderseite: Ivory, `logo-primary` links oben (30–35 mm Breite); Rückseite Anthrazit mit Symbol (Gold) zentriert. Kontaktdaten Hanken Grotesk 8 pt, Amber Ink/Schwarz auf Hell. Nur bestätigte Daten: Name, Funktion, Telefon **+49 160 8140656**, E-Mail, Web. Kein Foto des Fahrzeugs ohne echtes Foto. |
| **Fässer/Behälter/Etiketten** | Etikett Ivory mit `logo-vertical` oder Symbol (Gold), Text Schwarz. Pflicht: gut lesbarer Hinweis **„Nur gebrauchtes Speiseöl pflanzlicher Herkunft“** (Inhalt vom Inhaber freigeben). Einfarb-Druck: `logo-mono-black` auf Weiß/Gelb nach Folienmaterial. |
| **Arbeitskleidung** | Stick/Siebdruck: Symbol + Wortmarke einfarbig (Weiß auf Anthrazit, Schwarz auf Hell), mind. 60 mm Breite; keine Farbverläufe, max. 2 Stickfarben (Gold `#D4A017` + Weiß) |
| **Dokumente/Angebote** | Kopf: `logo-horizontal` (Höhe ≈ 14 mm) oben links, goldene Linie (1 pt) darunter; Fußzeile Secondary Text 8 pt mit Firmen- und Pflichtangaben; Haupttext Hanken Grotesk/Fallback Arial 10 pt Schwarz |
| **E-Mail-Signatur** | `brand/email-signature.html` (Platzhalter ersetzen, Logo `logo-email.png` von der Website einbinden) |
| **Social Media** | Profilbild `social-profile.png` (Symbol auf Anthrazit), Titelbild/Link-Vorschau `og-image.png`; Beiträge in Palette, ohne Fremdlogos, ohne Stockfotos als „echt“ |
| **Fahrzeug-Beschriftung** | Nur **Logo + Kontakt** (Telefon, Web) – **keine** Illustrationen von Tankwagen oder Behältern, die Industrie suggerieren. `logo-primary` (hell auf dunklem Lack: `-dark`; auf weißem/hellem Fahrzeug: einfarbig Schwarz oder Anthrazit-Folie), Mindesthöhe 12 cm, Telefonnummer in Hanken Grotesk Bold, ≥ 6 cm Schrifthöhe; Folienfarbe Gold nur als Fläche mit Schwarz kombinieren |

## 8. Dateien und Pflege

- Logos nie manuell bearbeiten; Änderungen in `src/components/brand/geometry.ts` bzw. `scripts/build-brand.ts`, danach `npm run brand`.
- Für Druckereien: SVG liefern (Schrift ist bereits in Pfade umgewandelt). PDF/EPS bei Bedarf aus SVG exportieren (Inkscape/Illustrator).
- Farben im Web stammen aus den Design-Tokens in `src/app/globals.css` und `src/lib/brand.ts`.
