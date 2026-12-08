# Admin-Handbuch

Anleitung für den Alltag im Administrationsbereich unter `https://<ihre-domain>/admin`.

## Anmelden und Sicherheit

- Anmeldung mit E-Mail und Passwort. Nach mehreren Fehlversuchen wird das Konto 15 Minuten gesperrt.
- **Zwei-Faktor-Authentifizierung (2FA) aktivieren:** *Sicherheit → Zwei-Faktor-Authentifizierung*. QR-Code mit einer Authenticator-App (z. B. Google Authenticator, Microsoft Authenticator, Aegis) scannen, Code bestätigen, die **8 Wiederherstellungscodes** ausdrucken/sicher aufbewahren.
- Passwort ändern: *Sicherheit → Passwort ändern* (mind. 12 Zeichen, drei Zeichenarten).
- Sitzungen: unter *Sicherheit → Aktive Sitzungen* lassen sich fremde Geräte abmelden. Nach 2 Stunden Inaktivität erfolgt automatisch eine Abmeldung.
- „Passwort vergessen“ sendet einen Link per E-Mail (benötigt funktionierendes SMTP).

## Rollen

| Rolle | Darf |
|---|---|
| **Administrator** | alles: Betrieb, Inhalte, Einstellungen, E-Mail-Vorlagen, Marke, Marketing, SEO/Weiterleitungen, Sicherheit/Benutzer, Datenschutz-Werkzeuge, Protokolle |
| **Redakteur** | Tagesgeschäft (Anfragen, Nachrichten, Kunden, Abholungen, Angebote) sowie Inhalte (Texte, Medien, Leistungen, Einsatzgebiete, FAQ) |

Nicht zugängliche Bereiche leiten Redakteure mit einem Hinweis zum Dashboard zurück. Benutzer anlegen/deaktivieren: *Sicherheit → Benutzer* (Administrator). Neue Benutzer erhalten einen Link, über den sie ihr Passwort selbst festlegen.

## Einrichtung (einmalig)

*Einrichtung* zeigt die Checkliste aller Angaben, die vor dem Livegang bestätigt werden müssen (Inhaber, E-Mail, Rechtsangaben, Einsatzgebiete, Ölarten, Konditionen, Zahlungsart, Behälter, Erreichbarkeit, kostenloses Angebot ja/nein, SMTP, 2FA, Backup, Fotos, Google-Profil, Tracking-Entscheidung). Automatisch erkennbare Punkte werden selbst abgehakt, die übrigen bestätigen Sie manuell (optional mit Notiz). Das Dashboard weist auf unvollständige Angaben hin. Die Checkliste im Detail: [PRE-LAUNCH-CHECKLIST.md](PRE-LAUNCH-CHECKLIST.md).

## Der typische Ablauf: Anfrage → Kunde → Angebot → Abholung

### 1. Anfrage eingeht

- Sie erhalten eine E-Mail (Empfängeradresse aus den Einstellungen) und im Admin erscheint die Anfrage unter **Anfragen** (Zähler in der Navigation).
- Jede Anfrage hat eine **Anfragenummer** (`ANF-JJJJ-NNNN`), alle Formulardaten, die **Herkunft** (Google Ads, organisch, direkt …) und den E-Mail-Status (Benachrichtigung/Bestätigung gesendet oder fehlgeschlagen – mit „Erneut senden“).
- Gleichzeitig wird automatisch ein **Kunde** (Status „Neu“) angelegt bzw. einem bestehenden Kunden mit gleicher E-Mail-Adresse zugeordnet.
- Anfrage bearbeiten: Status setzen (Neu → In Bearbeitung → Beantwortet → Angebot → Erledigt; „Spam“ und „Archiviert“ für Unerwünschtes), interne Notiz hinterlegen, Kunde öffnen.

### 2. Kontakt und Kunde pflegen

*Kunden → Kunde öffnen*:

- **Stammdaten** (Betrieb, Ansprechpartner, Telefon, E-Mail, Adresse, Menge, Behälter, Abholrhythmus, vereinbarte Konditionen, interne Notizen).
- **Status:** Neu · In Bearbeitung · Kontaktiert · Angebot erstellt · Angebot versendet · Angebot angenommen · Aktiver Kunde · Kein Interesse · Abgelehnt · Archiviert.
- **Kommunikation protokollieren:** Telefonat, E-Mail oder persönlicher Kontakt mit Datum; „Letzter Kontakt“ und „Nächster Kontakt“ pflegen (Wiedervorlage).
- **Kommentare** (nur intern) und Historie von Anfragen, Angeboten und Abholungen.
- **Zulässige Kommunikationskanäle** vermerken (Telefon/E-Mail/persönlich) – nur darüber wird kontaktiert.
- **E-Mail senden** aus Vorlagen (Antwort auf Anfrage, Terminvereinbarung, Erinnerung, Bestandskunden): Text kann vor dem Absenden angepasst werden; jede Nachricht wird einzeln und bewusst ausgelöst. Es gibt **keinen automatischen Massenversand** und keine Werbe-Newsletter.
- **Neue Interessenten manuell erfassen** (z. B. nach einem Besuch oder Anruf): *Kunden → Neuer Kunde*, Herkunft „Manuell“.

### 3. Angebot erstellen

*Angebote → Neues Angebot* (oder direkt aus Kunde/Anfrage): Kunde, Datum, Gültigkeit, Ölart, geschätzte Menge, **individuelle Ankaufskonditionen**, Abholvereinbarung, zusätzliche Bedingungen, interne Notiz.

- Zuerst als **Entwurf** speichern, die **Vorschau/PDF** prüfen (Logo, Firmendaten, Kundendaten, Bedingungen).
- **Versenden:** schickt das PDF per E-Mail mit der Vorlage „Angebot versendet“. Der Versand ist **gesperrt**, bis die nötigen Firmenangaben vorliegen (Inhaber, E-Mail, Steuerangabe, SMTP) – der Admin zeigt an, was fehlt.
- Status: Entwurf → Versendet → **Angenommen** (manuell eintragen, wenn der Kunde zustimmt) / Abgelehnt / Abgelaufen. Beim Annehmen wird der Kundenstatus entsprechend gesetzt.
- Es gibt **keine Standardpreise**: Preise/Konditionen tragen Sie je Angebot selbst ein.

### 4. Abholung planen und erfassen

*Abholungen → Neu*: Kunde (Adresse wird übernommen), geplanter Termin, geschätzte Menge, Anzahl Behälter, optional vereinbarter Preis/Gesamtsumme, Notiz.

- **Ansichten:** Liste, **Kalender** (Tag/Woche/Monat), Verlauf je Kunde.
- **Status:** Geplant → Bestätigt → **Abgeschlossen** (tatsächliche Menge in Litern eintragen!) / Verschoben / Storniert.
- **E-Mails:** „Abholtermin bestätigt“ und „Abholtermin geändert“ lassen sich direkt aus der Abholung versenden.
- **Auswertung:** Dashboard zeigt tatsächlich abgeholte Mengen; *Export (CSV)* für Buchhaltung/Excel (Datumsfilter).

## Nachrichten (Kontaktformular)

*Nachrichten*: eingehende Kontaktanfragen mit Status Neu / Gelesen / Beantwortet / Archiviert. Antwort per E-Mail-Programm oder über den Kunden-Eintrag; Absender kann einem Kunden zugeordnet werden.

## CSV-Import und -Export (Kunden)

- **Export:** *Kunden → Export*: CSV (UTF-8 mit BOM, Semikolon – öffnet in Excel korrekt) der aktuellen Filter.
- **Import:** *Kunden → Import*: CSV hochladen → **Prüfung/Vorschau** (Pflichtfelder, Formate, **Duplikate** nach E-Mail/Firma+PLZ) → nur gültige Zeilen werden importiert. Importierte Kunden erhalten Herkunft „Manuell“ und **keine** zulässigen Kommunikationskanäle, bis diese bewusst gesetzt werden.

## Website-Inhalte

Siehe [CONTENT.md](CONTENT.md): Texte bearbeiten (Entwurf → Vorschau → Veröffentlichen), Medien, Leistungen, Einsatzgebiete bestätigen, FAQ, SEO und Weiterleitungen.

## E-Mail-Vorlagen und Versandprotokoll

*E-Mail*: Betreff und Text aller Vorlagen anpassen (Platzhalter `{{…}}` mit Hilfe daneben), Vorlagen bei Bedarf deaktivieren (ausgenommen „Passwort zurücksetzen“). *E-Mail → Protokoll*: alle gesendeten/fehlgeschlagenen Nachrichten, **Erneut senden**. Siehe [SMTP.md](SMTP.md).

## Marketing

*Marketing*: Tracking (standardmäßig aus), Ads-Vorbereitung, Herkunftsstatistik, Kampagnen (UTM), anonym gezählte Telefonklicks/Formular-Absendungen. Siehe [GOOGLE-ADS.md](GOOGLE-ADS.md).

## Datenschutz im Alltag

*Datenschutz* (Administrator):

- **Aufbewahrungsfristen** (Einstellungen → Datenschutz & Aufbewahrung) und **Bereinigung**: zeigt vorab, was gelöscht würde (Trockenlauf), dann ausführen. Automatisch täglich per Cron möglich (siehe [DEPLOYMENT-PLESK.md](DEPLOYMENT-PLESK.md)).
- **Auskunft (Export):** vollständiger Datenauszug eines Kunden als Datei (am Kunden: *Datenauszug*).
- **Löschung/Anonymisierung:** Kunden ohne Abholungen/Angebote werden vollständig gelöscht; Kunden mit Geschäftsvorgängen werden **anonymisiert** (Personenbezug entfernt), da Belege aufbewahrt werden müssen. Die gesetzlichen Aufbewahrungsfristen prüfen Sie bitte mit dem Steuerberater.
- Jede Löschung/Anonymisierung erscheint im **Audit-Log** (*Protokolle*, Export möglich).

## Typische Fragen

| Frage | Antwort |
|---|---|
| Kunde meldet, keine Bestätigungs-E-Mail erhalten | *Anfragen → Anfrage → E-Mail-Status* bzw. *E-Mail → Protokoll*; „Erneut senden“; SMTP prüfen. Anfrage selbst ist gespeichert. |
| Wie ändere ich die Telefonnummer? | *Einstellungen → Unternehmen* (wirkt überall). |
| Wie blende ich eine Stadt ein? | *Einsatzgebiete → Bestätigt* (+ optional Landingpage aktiv). |
| Text ist falsch geschrieben | *Inhalte → Gruppe → ändern → Entwurf speichern → Veröffentlichen*. |
| Spam-Anfrage | Status „Spam“ setzen; wird nicht als aktiver Kunde geführt. |
| Passwort/2FA verloren | [TROUBLESHOOTING.md](TROUBLESHOOTING.md) |

## Fahrzeughandel

Unter **Fahrzeughandel** können Sie Verkaufsangebote mit Kategorie, Beschreibung, Gesamtpreis und Bild anlegen. Mit **Auf der Website veröffentlichen** wird das Inserat auf `/fahrzeughandel` sichtbar. Im Bearbeitungsformular können Sie ein Inserat ausblenden oder über **Angebot löschen** dauerhaft entfernen. Anfragen zum Ankauf und Verkauf erscheinen unter **Nachrichten** und können über **Handelsanfragen** gefiltert werden.

## Rechnungen

Tragen Sie zuerst die vollständigen Firmendaten und Ihre Steuernummer oder USt-IdNr. in den Einstellungen ein. Unter **Einstellungen → Rechnungen** hinterlegen Sie Kontoinhaber, IBAN und gegebenenfalls BIC. Unter **Einstellungen → E-Mail** können Sie den bestehenden SMTP-Versand prüfen.

Unter **Rechnungen → Rechnung erstellen** geben Sie den Rechnungsempfänger, die Rechnungspositionen und das Liefer- oder Leistungsdatum ein. Bei regulärer Besteuerung geben Sie Netto-Einzelpreise ein. Bei Kleinunternehmern und der Differenzbesteuerung geben Sie Endpreise ein. Die passende Besteuerung für den jeweiligen Vorgang ist vor Ausstellung zu prüfen.

Offene Rechnungen enthalten einen SEPA-GiroCode. Die Banking-App übernimmt Empfänger, IBAN, Betrag und Rechnungsnummer, sofern sie GiroCodes unterstützt. Die Rechnungsnummer wird beim Ausstellen automatisch und fortlaufend vergeben, z. B. RE-2026-0001. Beim Ausstellen können Sie das PDF direkt an die angegebene E-Mail-Adresse senden. Ohne eingerichteten SMTP-Versand können Sie den Beleg ausstellen, das PDF herunterladen und über Ihr eigenes Postfach anhängen. Ist der Versand vorübergehend gestört, bleibt der Beleg gespeichert und kann später erneut versendet werden. Das beim Ausstellen erzeugte PDF bleibt archiviert und wird unverändert heruntergeladen oder versendet. Der Versandverlauf ist am Beleg und im E-Mail-Protokoll einsehbar.
