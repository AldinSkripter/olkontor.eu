# Rechtliche Selbstprüfung (Stand vor Livegang)

Dies ist **keine Rechtsberatung**. Die Texte sind sorgfältig aus den Firmendaten erzeugte Entwürfe; vor dem Livegang sollte eine Rechtsanwältin/ein Rechtsanwalt oder der Datenschutzbeauftragte sie einmal prüfen.

## Abgedeckt
| Anforderung | Umsetzung |
|---|---|
| Impressum § 5 DDG (Name, Anschrift, Telefon **und** E-Mail, USt-IdNr., Verantwortlicher § 18 Abs. 2 MStV) | automatisch aus den Einstellungen; von jeder Seite im Footer erreichbar |
| Datenschutzerklärung (Art. 13 DSGVO): Verantwortlicher, Zwecke, Rechtsgrundlagen, Speicherdauer, Empfänger, Betroffenenrechte, Beschwerdebehörde (LfDI Baden-Württemberg) | automatisch, abschnittsweise je nach aktiven Funktionen |
| Hosting (IONOS SE) inkl. Hinweis auf Auftragsverarbeitung | in der Datenschutzerklärung |
| Microsoft-Postfach (Hotmail/Outlook) | wird automatisch erwähnt, solange die Firmen-E-Mail bei Microsoft liegt |
| Cookies/TDDDG § 25 | nur technisch notwendiger Cookie `ok_consent`; Tracking/Maps nur nach Einwilligung und standardmäßig aus |
| Formulare: Hinweis auf Datenschutz, Einwilligung zur Kenntnisnahme, Datensparsamkeit | vorhanden |
| Löschfristen, Export und Löschung von Kundendaten | im Admin (Datenschutz, CRM) |
| Verschlüsselung (HTTPS/HSTS), Sicherheits-Header, Zugriffsprotokoll | vorhanden |

## Vom Inhaber zu erledigen (Website kann das nicht ersetzen)
1. **Registereintrag:** Registergericht „Amtsgericht Bühl“ ist hinterlegt, die **Registernummer** (z. B. HRA …) fehlt. Beides gehört zusammen; besteht keine Eintragung, das Registergericht unter Einstellungen → Rechtliches entfernen.
2. **Abfallrecht prüfen:** Gebrauchtes Speiseöl ist in der Regel Abfall. Für Sammlung, Beförderung und Ankauf können Anzeige-/Erlaubnispflichten (KrWG), Nachweis- und Registerpflichten gelten. Bei der zuständigen Behörde bzw. Anwalt klären; vorhandene Erlaubnisse unter Einstellungen → Rechtliches → „Behördliche Zulassungen“ eintragen (erscheinen dann im Impressum).
3. **Auftragsverarbeitung mit IONOS:** Vertrag nach Art. 28 DSGVO im IONOS-Kundencenter abschließen/bestätigen.
4. **Verfahrensverzeichnis (Art. 30 DSGVO)** und technische/organisatorische Maßnahmen intern dokumentieren.
5. **Verbraucherstreitbeilegung:** Standardsatz im Impressum bestätigen (Angebot richtet sich nur an Gewerbetreibende).
6. **E-Mail-Adresse:** Für den Geschäftsbetrieb ist eine eigene Domain-Adresse professioneller als Hotmail; bei Wechsel Einstellungen anpassen (Text zur Microsoft-Verarbeitung entfällt automatisch).
7. **Logfile-Speicherdauer** beim Hoster festlegen und im Datenschutztext (Inhalte → Datenschutz) konkretisieren.
8. Preise/Konditionen werden bewusst nicht veröffentlicht; Angebote enthalten nur das, was im Admin eingetragen wird.

Die Admin-Seite **Einrichtung** zeigt die offenen Punkte; `getLegalMissing()` listet fehlende Pflichtangaben.
