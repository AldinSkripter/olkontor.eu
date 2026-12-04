# Lizenzen und Assets

## Schriften

| Schrift | Verwendung | Lizenz | Bezug |
|---|---|---|---|
| **Bricolage Grotesque** (variabel) | Überschriften | SIL Open Font License 1.1 | npm `@fontsource-variable/bricolage-grotesque` |
| **Hanken Grotesk** (variabel) | Fließtext, Oberfläche, Wortmarke (ExtraBold als Vektorpfad) | SIL Open Font License 1.1 | npm `@fontsource-variable/hanken-grotesk` |

- Beide Schriften sind **lokal gehostet** (`src/app/fonts/*.woff2`, eingebunden über `next/font/local`). Es gibt **keine Verbindung zu Google Fonts** oder anderen Schriftservern (wichtig für DSGVO und Performance).
- Die SIL OFL 1.1 erlaubt kommerzielle Nutzung, Einbettung und Weitergabe; die Schriften dürfen nicht allein verkauft werden. Lizenztexte liegen den npm-Paketen bei (`node_modules/@fontsource*/…/LICENSE`).
- Die Wortmarke „ÖL-KONTOR“ im Logo ist in Vektorpfade umgewandelt (Hanken Grotesk ExtraBold). Für Drucksachen genügt die SVG-Datei; die Schrift muss nicht installiert sein.

## Logo und Branding

Das Logo (Ö-Symbol, Wortmarke, Varianten, Favicons, Open-Graph-Bild, Social-Profilbild) ist eine **Originalgestaltung für Öl-Kontor**, erzeugt aus eigener Geometrie (`src/components/brand/geometry.ts`, `scripts/build-brand.ts`). Es verwendet **keine** Icon-Bibliothek und keine Clip-Art. Alle Rechte liegen beim Auftraggeber.

## Illustrationen und Piktogramme

- Die Illustration im Hero (Sammelfass, Kanister, Öltropfen), die Ring-Grafiken und die Leistungs-Piktogramme sind **eigene Vektorzeichnungen** (SVG im Quelltext, `src/components/site/HeroArt.tsx`, `src/components/ui/icons.tsx`).
- Die kleinen Linien-Icons (Pfeil, Telefon, …) sind ebenfalls eigene Zeichnungen im Quelltext.

## Fotos

**Das Paket enthält keine Fotos und keine Stock-Fotos.** Anstelle von Fotos werden die oben genannten Illustrationen verwendet; sie werden an keiner Stelle als echte Fotos des Unternehmens, von Mitarbeitern oder Fahrzeugen ausgegeben.

**Eigene Fotos einsetzen:**

1. *Medien → Hochladen* (JPG/PNG/WebP/AVIF, ≥ 1200 px Breite), **Alternativtext** ausfüllen.
2. *Inhalte → Startseite – Hero → Foto*: Medium auswählen und Alternativtext angeben, speichern und veröffentlichen. Weitere Bildfelder der Inhalte funktionieren genauso.
3. Rechte: nur eigene Fotos oder Material mit nachweisbarer Lizenz; bei erkennbaren Personen Einwilligung. Quellen/Lizenzen intern dokumentieren (z. B. in einer Tabelle neben den Originaldateien).
4. Bildsprache (Brand Guidelines): Fässer, Sammelbehälter, Küche, Fritteuse, Abholung im Betrieb – **keine** Tanklaster, Raffinerien, Tankstellen oder Motoröl.

Stock-Fotos (falls später gewünscht): nur von Anbietern mit klarer kommerzieller Lizenz, Lizenznachweis aufbewahren, nicht als „echt“ darstellen, nicht in Nahaufnahmen von Personen/Marken, die Rückschlüsse auf Dritte zulassen.

## Software-Abhängigkeiten

Verwendet werden ausschließlich Open-Source-Pakete mit permissiven Lizenzen (überwiegend MIT/Apache-2.0/ISC/BSD): u. a. Next.js, React, Prisma, Tailwind CSS, Zod, nodemailer, pdf-lib, sharp (Apache-2.0; enthält libvips/LGPL-Komponenten als dynamisch gebundene Binärdateien), `@node-rs/argon2`, `otpauth`, `qrcode`, `pg`. Vollständige Liste und Versionen: `package.json` / `package-lock.json`. Lizenzübersicht erzeugen:

```bash
npx license-checker --production --summary
```

Es sind keine Dienste mit Pflicht-Hosting (Vercel, Firebase, Supabase …) eingebunden.

## Externe Dienste

Standardmäßig werden **keine** externen Ressourcen geladen (keine CDN-Schriften, keine Tracking-Skripte, keine Karten). Optional, nur nach Konfiguration **und** Einwilligung: Google Tag Manager, Google Analytics 4, Google Ads, Google Maps.
