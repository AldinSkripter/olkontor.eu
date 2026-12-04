# E-Mail (SMTP)

Öl-Kontor versendet E-Mails über einen SMTP-Server (nodemailer): Eingangsbestätigungen, Benachrichtigungen, Angebote, Termin-E-Mails, Passwort-Reset. **Ohne SMTP-Konfiguration werden Anfragen trotzdem gespeichert** – nur der E-Mail-Versand schlägt (protokolliert) fehl.

## Konfiguration im Admin

*Admin → Einstellungen → E-Mail (SMTP)*

| Feld | Bedeutung | Beispiel |
|---|---|---|
| SMTP-Host | Server, muss zum TLS-Zertifikat passen | `mail.beispiel.de` |
| SMTP-Port | 587 (STARTTLS) oder 465 (SSL/TLS) | `587` |
| Verschlüsselung | STARTTLS (Port 587), SSL/TLS (Port 465), keine (nicht empfohlen) | STARTTLS |
| Benutzername | meist die volle E-Mail-Adresse | `anfragen@beispiel.de` |
| Passwort | wird **AES-256-GCM-verschlüsselt** gespeichert (Schlüssel aus `APP_SECRET`), nie im Klartext angezeigt | |
| Absendername | erscheint beim Empfänger | `Öl-Kontor` |
| Absenderadresse | muss zum Postfach/zur Domain passen (SPF/DKIM!) | `anfragen@beispiel.de` |
| Empfängeradresse | Ziel der Benachrichtigungen über neue Anfragen und Nachrichten | `inhaber@beispiel.de` |

Danach **„SMTP testen“**: prüft Verbindung und Anmeldung und sendet auf Wunsch eine Testnachricht an eine angegebene Adresse.

## Plesk-Mailkonto verwenden

1. *Mail → E-Mail-Adresse erstellen*: `anfragen@beispiel.de`, Passwort setzen.
2. Server-Daten: Host = Servername/`mail.beispiel.de`, Port 587 + STARTTLS (alternativ 465 + SSL/TLS). Die Postfix-Submission-Ports sind in Plesk standardmäßig aktiv; in der Firewall freigeben, falls der Server **extern** angesprochen wird (bei Versand vom selben Server genügt `localhost`/Servername).
3. Verwendet die App `localhost` als Host, wird ein selbstsigniertes oder abweichendes Zertifikat zum Problem (Zertifikatsname ≠ `localhost`). Deshalb den Hostnamen des Zertifikats verwenden (`mail.beispiel.de`).

## Zustellbarkeit: SPF, DKIM, DMARC

Ohne diese Einträge landen E-Mails häufig im Spam.

- **SPF** (TXT-Eintrag der Domain): `v=spf1 +a +mx +ip4:SERVER-IP ~all` (Plesk legt einen passenden Eintrag an, wenn Plesk-DNS genutzt wird).
- **DKIM:** Plesk → *Mail → Mail-Einstellungen der Domain → „DKIM-Spamschutz zum Signieren ausgehender E-Mails verwenden“*. Plesk veröffentlicht den DKIM-Schlüssel im DNS (bei externem DNS den angezeigten TXT-Eintrag `default._domainkey` selbst anlegen).
- **DMARC** (TXT `_dmarc.beispiel.de`): zunächst `v=DMARC1; p=none; rua=mailto:dmarc@beispiel.de`, nach einigen Wochen ohne Probleme auf `p=quarantine` erhöhen.
- **Reverse-DNS (PTR)** der Server-IP auf den Mailserver-Hostnamen setzen (beim VPS-Anbieter).
- Test: <https://www.mail-tester.com/> – Testmail an die dort genannte Adresse senden (z. B. über *SMTP testen*).

## Ausfallsicherheit und Fehlerprotokoll

- Eine Anfrage wird **zuerst gespeichert**, dann werden die E-Mails nachgelagert versendet. Schlägt der Versand fehl, geht nichts verloren.
- *Admin → E-Mail → Protokoll* listet jede E-Mail mit Status (Gesendet / Fehlgeschlagen), Fehlermeldung und Versuchen. **„Erneut senden“** wiederholt den Versand (Angebots-PDFs werden dabei neu erzeugt).
- Beim Anfrage-Eingang werden pro Empfängeradresse höchstens 3 Bestätigungen pro Stunde gesendet (Schutz vor Missbrauch als Spam-Relay).
- Fehlerdetails zusätzlich in *Admin → Protokolle* (Fehlerprotokoll).

## E-Mail-Vorlagen

*Admin → E-Mail*: Betreff und Text aller Vorlagen sind bearbeitbar (Platzhalter wie `{{name}}`, `{{anfragenummer}}`). Layout (Logo, Gold/Anthrazit, Fußzeile mit Unternehmensangaben) ist fest. Die Fußzeile übernimmt Inhaber, USt-IdNr. usw. aus den Einstellungen – tragen Sie diese vor dem Livegang ein.

## Fehlersuche

| Symptom | Prüfen |
|---|---|
| „SMTP ist nicht konfiguriert“ | Host **und** Absenderadresse speichern |
| `Invalid login` / `535` | Benutzername = volle Adresse? Passwort richtig? Plesk-Postfach aktiv? |
| `self-signed certificate` / `hostname mismatch` | Host auf den Zertifikatsnamen ändern, nicht `localhost`/IP |
| `Connection timeout` | Port/Firewall; Port 25 wird von vielen Anbietern blockiert – 587/465 verwenden |
| Mails kommen im Spam an | SPF/DKIM/DMARC/PTR prüfen (s. o.) |
| Admin erhält keine Benachrichtigung | „Empfängeradresse“ gesetzt? Sonst wird die geschäftliche E-Mail-Adresse (Einstellungen → Unternehmen) genutzt |
