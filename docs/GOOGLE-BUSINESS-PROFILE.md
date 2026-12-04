# Google Business Profile und lokale Sichtbarkeit

Ziel: Restaurants und Betriebe in Baden-Württemberg finden Öl-Kontor in der Google-Suche und auf Google Maps. **Wichtig: Es dürfen weder Bewertungen noch Zahlen erfunden werden** – das Profil muss die tatsächliche Situation widerspiegeln.

## 1. Profiltyp: Service Area Business (SAB)

Öl-Kontor fährt zu den Kunden und empfängt nach aktuellem Stand **keine Besucher** an der Adresse (Steinmauerweg 8, 77886 Lauf). Google erlaubt für solche Unternehmen ein **Profil ohne öffentlich angezeigte Adresse**:

1. <https://business.google.com> → Unternehmen hinzufügen → Name: **Öl-Kontor** (genau wie im Impressum, keine zusätzlichen Schlüsselwörter im Namen).
2. Frage „Möchten Sie Kunden an Ihrem Standort begrüßen?“ → **Nein** (nur Besuche beim Kunden).
3. Adresse für die Verifizierung eingeben (Steinmauerweg 8, 77886 Lauf) und **„Meine Adresse nicht anzeigen“ / „Ich liefere Waren und Dienstleistungen zu meinen Kunden“** wählen. Die Adresse bleibt dann privat.
4. **Servicegebiete** eintragen – nur Gebiete, die tatsächlich bedient werden (siehe Abschnitt 4).
5. Telefon: **+49 160 8140656** (genau diese Nummer, keine weiteren).
6. Website: die Startseite oder – für Anzeigen – `/altspeiseoel-verkaufen` (siehe unten).

> Wird später ein Standort mit Publikumsverkehr eröffnet (feste Öffnungszeiten, Kunden dürfen kommen), kann das Profil umgestellt werden. Dann im Admin *Einstellungen → Lokales SEO & Google* „Adresse ist für Besucher geöffnet“ aktivieren und „Service Area Business“ deaktivieren.

## 2. NAP-Konsistenz (Name, Address, Phone)

Name, Adresse und Telefonnummer müssen **überall identisch** sein: Website (Impressum, Kontakt, Footer, strukturierte Daten), Google-Profil, Branchenverzeichnisse, Social-Media-Profile.

| Feld | Schreibweise |
|---|---|
| Name | Öl-Kontor |
| Adresse | Steinmauerweg 8, 77886 Lauf, Deutschland |
| Telefon | +49 160 8140656 |

Die Website liest diese Werte aus *Admin → Einstellungen → Unternehmen* und gibt sie einheitlich in Footer, Kontaktseite, Impressum und im `LocalBusiness`-Schema (JSON-LD) aus. Änderungen dort wirken überall. Die Adresse steht aus Rechtsgründen im Impressum (Pflichtangabe); im Google-Profil bleibt sie als SAB verborgen.

## 3. Kategorien und Beschreibung

- **Hauptkategorie:** eine zutreffende, z. B. „Recycling-Center“ bzw. „Abfallentsorgungsdienst“ – in der Kategorieauswahl prüfen, was Google für den eigenen Ankauf von Altspeiseöl anbietet. Maßgeblich ist, was tatsächlich angeboten wird (Ankauf und Abholung gebrauchter Speiseöle und pflanzlicher Fette von Gewerbe).
- **Zusatzkategorien:** sparsam, nur passende.
- **Beschreibung (max. 750 Zeichen), Vorschlag:** „Öl-Kontor kauft gebrauchtes Speiseöl, Frittieröl und pflanzliche Fette von Restaurants, Hotels, Imbissen und Großküchen in Baden-Württemberg an und holt sie nach Terminvereinbarung ab. Konditionen werden individuell vereinbart. Unverbindliche Anfrage über die Website oder telefonisch.“ (Nur aussagen, die der Inhaber bestätigt hat.)
- **Leistungen** im Profil: Altspeiseöl-Ankauf, Frittieröl-Abholung, Abholung pflanzlicher Öle und Fette – ohne Preise, solange keine festen Preise bestehen.
- **Öffnungszeiten/Erreichbarkeit:** nur eintragen, wenn bestätigt. Als SAB keine Öffnungszeiten für Besucher vortäuschen.
- **Fotos:** nur echte Fotos des Unternehmens (Fahrzeug mit Logo, Sammelbehälter, Team) mit eigenen Rechten. **Keine Stock-Fotos als „echt“ ausgeben.**
- **Bewertungen:** Kunden dürfen höflich um eine ehrliche Bewertung gebeten werden. **Keine** gekauften, selbst geschriebenen oder gefilterten Bewertungen – das verstößt gegen Googles Richtlinien und gegen das Wettbewerbsrecht. Auf der Website werden **keine** Bewertungen oder Sterne angezeigt, solange keine echten, belegbaren vorliegen.

## 4. Einsatzgebiete abstimmen

Servicegebiete im Google-Profil und **bestätigte** Einsatzgebiete auf der Website müssen übereinstimmen:

1. *Admin → Einsatzgebiete*: Gebiet auf **„Bestätigt“** setzen (nur wenn dort tatsächlich abgeholt wird).
2. Für bestätigte Orte optional die **Landingpage** aktivieren (`/einsatzgebiet/<ort>`). Die Seite erscheint erst dann in der Sitemap und wird in Footer und Einsatzgebiet-Übersicht verlinkt. Jede Landingpage hat eigenen Inhalt – bitte vor Aktivierung lesen und anpassen.
3. Im Google-Profil dieselben Orte eintragen (max. 20).

## 5. Verifizierung

Google verifiziert per Postkarte, Telefon/SMS, E-Mail oder Video. Bei der Postkarte kommt ein Code an die Adresse in Lauf – bitte jemanden dafür bereithalten. Bis zur Verifizierung ist das Profil nicht sichtbar.

## 6. Profil mit der Website verbinden

1. *Admin → Einstellungen → Lokales SEO & Google*: **Google Business Profile URL** eintragen (Kurzlink „Teilen → Profil teilen“ bzw. die Maps-URL). Sie wird im `sameAs`-Feld der strukturierten Daten ausgegeben.
2. **Landingpage verlinken:** In der Website-Angabe des Profils die Startseite angeben; für Google Ads `/altspeiseoel-verkaufen`. Für Profil-Links Kampagnenparameter ergänzen, damit die Herkunft im Admin erscheint:  
   `https://beispiel.de/?utm_source=google&utm_medium=organic&utm_campaign=gbp`
3. **Google Maps auf der Kontaktseite:** nur, wenn gewünscht (*Einstellungen → Lokales SEO → Google Maps einbinden* + Embed-URL). Die Karte wird erst nach aktiver Zustimmung der Besucher geladen (DSGVO). Eine Karte ist bei SAB meist nicht sinnvoll, da die Adresse nicht für Besucher gedacht ist.

## 7. Search Console und Bing Webmaster Tools

**Google Search Console** (<https://search.google.com/search-console>):

1. Property „URL-Präfix“ mit `https://beispiel.de` anlegen.
2. Verifizierung per **HTML-Tag**: den `content`-Wert des Meta-Tags `google-site-verification` kopieren und im Admin unter *Einstellungen → Lokales SEO & Google → Search-Console-Code* eintragen. Die Website gibt das Meta-Tag dann automatisch aus. Danach „Bestätigen“ klicken.
3. Sitemap einreichen: `https://beispiel.de/sitemap.xml`.
4. Regelmäßig prüfen: Abdeckung, Suchanfragen, Core Web Vitals.

**Bing Webmaster Tools** (<https://www.bing.com/webmasters>): Website hinzufügen, Verifizierung per Meta-Tag → Wert (`msvalidate.01`) im Admin eintragen; Sitemap einreichen (oder Import aus der Search Console).

## 8. Weitere Einträge (optional)

Konsistente Einträge in Branchenverzeichnissen (z. B. Gelbe Seiten, Das Örtliche, Bing Places) – immer mit identischem NAP. Kein Linkkauf, keine Verzeichnisse mit zweifelhaftem Ruf.

## Checkliste

- [ ] Profil als Service Area Business angelegt, Adresse verborgen
- [ ] Name, Telefon, Adresse identisch mit Website/Impressum
- [ ] Servicegebiete = bestätigte Einsatzgebiete
- [ ] Beschreibung und Leistungen ohne unbelegte Versprechen
- [ ] Verifizierung abgeschlossen
- [ ] Profil-URL im Admin eingetragen
- [ ] Search Console und Bing verifiziert, Sitemap eingereicht
- [ ] Keine erfundenen Bewertungen/Fotos
