/** E-Mail-Vorlagen: Standardtexte (deutsch). Betreff/Text/Aktiv-Status sind im Admin überschreibbar. */

export type EmailTemplateKey =
  | 'inquiry_received'
  | 'inquiry_admin'
  | 'contact_received'
  | 'contact_admin'
  | 'offer_sent'
  | 'invoice_sent'
  | 'pickup_confirmed'
  | 'pickup_changed'
  | 'password_reset'
  | 'reply_inquiry'
  | 'appointment'
  | 'pickup_reminder'
  | 'existing_customer';

export type EmailTemplateDef = {
  key: EmailTemplateKey;
  name: string;
  /** Empfänger: Kunde, Administrator oder manuell (CRM) */
  audience: 'customer' | 'admin' | 'manual';
  description: string;
  subject: string;
  body: string;
  placeholders: string[];
  /** Systemvorlagen (Passwort-Reset) können nicht deaktiviert werden */
  locked?: boolean;
};

export const PLACEHOLDER_HELP: Record<string, string> = {
  firma: 'Name von Öl-Kontor',
  telefon: 'Telefonnummer von Öl-Kontor',
  email_firma: 'E-Mail-Adresse von Öl-Kontor',
  name: 'Ansprechpartner/in des Empfängers',
  betrieb: 'Name des Betriebs',
  anfragenummer: 'Nummer der Anfrage',
  zusammenfassung: 'Tabelle mit den übermittelten Angaben',
  rechnungsnummer: 'Nummer der Rechnung',
  angebotsnummer: 'Nummer des Angebots',
  gueltig_bis: 'Gültigkeit des Angebots',
  termin: 'Abholtermin (Datum, Uhrzeit)',
  alter_termin: 'Bisheriger Abholtermin',
  adresse: 'Abholadresse',
  menge: 'Geschätzte Menge',
  link: 'Link (z. B. zum Zurücksetzen)',
  nachricht: 'Nachricht des Absenders',
  absender: 'Name des Absenders (Kontaktformular)',
  admin_link: 'Link zum Admin-Bereich',
  gueltig_minuten: 'Gültigkeitsdauer des Links in Minuten',
};

export const EMAIL_TEMPLATES: EmailTemplateDef[] = [
  {
    key: 'invoice_sent',
    name: 'Rechnung als PDF',
    audience: 'customer',
    description: 'Versand einer ausgestellten Rechnung mit PDF-Anhang.',
    subject: 'Ihre Rechnung {{rechnungsnummer}} von {{firma}}',
    body: `Guten Tag {{name}},

vielen Dank für Ihr Vertrauen. Ihre Rechnung {{rechnungsnummer}} finden Sie als PDF im Anhang.

{{zusammenfassung}}

Bei Fragen zu Ihrer Rechnung sind wir gerne für Sie da.

Mit freundlichen Grüßen
Ihr Team von {{firma}}`,
    placeholders: ['firma', 'name', 'rechnungsnummer', 'zusammenfassung'],
    locked: true,
  },
  {
    key: 'inquiry_received',
    name: 'Anfrage erhalten',
    audience: 'customer',
    description: 'Automatische Bestätigung an den Kunden nach dem Absenden des Angebotsformulars.',
    subject: 'Ihre Anfrage bei {{firma}} ({{anfragenummer}})',
    body: `Guten Tag {{name}},

vielen Dank für Ihre Anfrage. Wir haben sie unter der Nummer **{{anfragenummer}}** erhalten und melden uns bei Ihnen, um die Einzelheiten zu besprechen.

{{zusammenfassung}}

Bei Rückfragen erreichen Sie uns telefonisch unter {{telefon}}.

Mit freundlichen Grüßen
{{firma}}`,
    placeholders: ['firma', 'telefon', 'name', 'betrieb', 'anfragenummer', 'zusammenfassung'],
  },
  {
    key: 'inquiry_admin',
    name: 'Neue Anfrage für Administrator',
    audience: 'admin',
    description: 'Benachrichtigung an die interne Empfängeradresse bei jeder neuen Anfrage.',
    subject: 'Neue Anfrage {{anfragenummer}}: {{betrieb}}',
    body: `Es ist eine neue Anfrage über die Website eingegangen.

{{zusammenfassung}}

[[button:Anfrage im Admin öffnen|{{admin_link}}]]`,
    placeholders: ['firma', 'betrieb', 'name', 'anfragenummer', 'zusammenfassung', 'admin_link'],
  },
  {
    key: 'contact_received',
    name: 'Kontaktanfrage erhalten',
    audience: 'customer',
    description: 'Eingangsbestätigung nach dem Absenden des Kontaktformulars.',
    subject: 'Ihre Nachricht an {{firma}}',
    body: `Guten Tag {{name}},

vielen Dank für Ihre Nachricht. Wir haben sie erhalten und melden uns bei Ihnen.

Ihre Nachricht an uns:

{{nachricht}}

Dringende Anliegen besprechen wir gern telefonisch unter {{telefon}}.

Mit freundlichen Grüßen
{{firma}}`,
    placeholders: ['firma', 'telefon', 'name', 'nachricht'],
  },
  {
    key: 'contact_admin',
    name: 'Neue Kontaktnachricht für Administrator',
    audience: 'admin',
    description: 'Benachrichtigung an die interne Empfängeradresse bei neuen Kontaktnachrichten.',
    subject: 'Neue Kontaktnachricht von {{absender}}',
    body: `Über das Kontaktformular ist eine neue Nachricht eingegangen.

{{zusammenfassung}}

[[button:Nachricht im Admin öffnen|{{admin_link}}]]`,
    placeholders: ['firma', 'absender', 'nachricht', 'zusammenfassung', 'admin_link'],
  },
  {
    key: 'offer_sent',
    name: 'Angebot versendet',
    audience: 'customer',
    description: 'Versand eines Angebots (PDF im Anhang).',
    subject: 'Ihr Angebot {{angebotsnummer}} von {{firma}}',
    body: `Guten Tag {{name}},

vielen Dank für Ihr Interesse. Im Anhang finden Sie unser Angebot **{{angebotsnummer}}** für {{betrieb}}.

Das Angebot ist gültig bis: {{gueltig_bis}}.

Wenn Sie Fragen haben oder Details anpassen möchten, melden Sie sich gern telefonisch unter {{telefon}} oder antworten Sie auf diese E-Mail.

Mit freundlichen Grüßen
{{firma}}`,
    placeholders: ['firma', 'telefon', 'name', 'betrieb', 'angebotsnummer', 'gueltig_bis'],
  },
  {
    key: 'pickup_confirmed',
    name: 'Abholtermin bestätigt',
    audience: 'customer',
    description: 'Bestätigung eines vereinbarten Abholtermins.',
    subject: 'Abholtermin bestätigt: {{termin}}',
    body: `Guten Tag {{name}},

hiermit bestätigen wir Ihren Abholtermin:

{{zusammenfassung}}

Bitte stellen Sie das Altspeiseöl bis zum Termin in einem geeigneten, dicht verschlossenen Sammelbehälter bereit. Falls sich etwas ändert, geben Sie uns bitte rechtzeitig Bescheid: {{telefon}}.

Mit freundlichen Grüßen
{{firma}}`,
    placeholders: ['firma', 'telefon', 'name', 'betrieb', 'termin', 'adresse', 'menge', 'zusammenfassung'],
  },
  {
    key: 'pickup_changed',
    name: 'Abholtermin geändert',
    audience: 'customer',
    description: 'Information über einen verschobenen oder geänderten Abholtermin.',
    subject: 'Abholtermin geändert: neuer Termin {{termin}}',
    body: `Guten Tag {{name}},

Ihr Abholtermin hat sich geändert.

{{zusammenfassung}}

Sollte der neue Termin nicht passen, rufen Sie uns bitte kurz an: {{telefon}}.

Mit freundlichen Grüßen
{{firma}}`,
    placeholders: ['firma', 'telefon', 'name', 'betrieb', 'termin', 'alter_termin', 'adresse', 'zusammenfassung'],
  },
  {
    key: 'password_reset',
    name: 'Passwort zurücksetzen',
    audience: 'customer',
    locked: true,
    description: 'Link zum Zurücksetzen des Admin-Passworts (Systemvorlage, immer aktiv).',
    subject: 'Passwort zurücksetzen – {{firma}} Administration',
    body: `Guten Tag {{name}},

für Ihr Konto im Administrationsbereich wurde das Zurücksetzen des Passworts angefordert.

[[button:Neues Passwort festlegen|{{link}}]]

Der Link ist {{gueltig_minuten}} Minuten gültig und kann nur einmal verwendet werden. Wenn Sie das Zurücksetzen nicht angefordert haben, können Sie diese E-Mail ignorieren – Ihr Passwort bleibt unverändert.`,
    placeholders: ['firma', 'name', 'link', 'gueltig_minuten'],
  },
  {
    key: 'reply_inquiry',
    name: 'Antwort auf eine Anfrage',
    audience: 'manual',
    description: 'Manuelle Antwort an einen Interessenten nach einer Anfrage (aus dem Admin versendbar).',
    subject: 'Ihre Anfrage {{anfragenummer}} bei {{firma}}',
    body: `Guten Tag {{name}},

vielen Dank für Ihre Anfrage zur Abholung von Altspeiseöl.

[Hier Ihre persönliche Antwort einfügen]

Wenn Sie möchten, vereinbaren wir telefonisch unter {{telefon}} die nächsten Schritte.

Mit freundlichen Grüßen
{{firma}}`,
    placeholders: ['firma', 'telefon', 'name', 'betrieb', 'anfragenummer'],
  },
  {
    key: 'appointment',
    name: 'Terminvereinbarung',
    audience: 'manual',
    description: 'Vorschlag oder Abstimmung eines Termins.',
    subject: 'Terminabstimmung: Abholung bei {{betrieb}}',
    body: `Guten Tag {{name}},

wir würden die Abholung gern wie folgt einplanen:

**Terminvorschlag:** {{termin}}
**Abholadresse:** {{adresse}}

Bitte teilen Sie uns kurz mit, ob der Termin für Sie passt. Alternativ erreichen Sie uns unter {{telefon}}.

Mit freundlichen Grüßen
{{firma}}`,
    placeholders: ['firma', 'telefon', 'name', 'betrieb', 'termin', 'adresse'],
  },
  {
    key: 'pickup_reminder',
    name: 'Erinnerung an einen vereinbarten Termin',
    audience: 'manual',
    description: 'Freundliche Erinnerung kurz vor der Abholung.',
    subject: 'Erinnerung: Abholung am {{termin}}',
    body: `Guten Tag {{name}},

zur Erinnerung: Wir holen Ihr Altspeiseöl wie vereinbart ab.

**Termin:** {{termin}}
**Adresse:** {{adresse}}

Bitte stellen Sie den Sammelbehälter zugänglich bereit. Bei Änderungen erreichen Sie uns unter {{telefon}}.

Mit freundlichen Grüßen
{{firma}}`,
    placeholders: ['firma', 'telefon', 'name', 'betrieb', 'termin', 'adresse'],
  },
  {
    key: 'existing_customer',
    name: 'Kommunikation mit Bestandskunden',
    audience: 'manual',
    description: 'Individuelle Mitteilung an bestehende Kunden (keine Massenwerbung).',
    subject: 'Information von {{firma}}',
    body: `Guten Tag {{name}},

[Hier Ihre Mitteilung an den Kunden einfügen]

Bei Fragen sind wir unter {{telefon}} für Sie erreichbar.

Mit freundlichen Grüßen
{{firma}}`,
    placeholders: ['firma', 'telefon', 'name', 'betrieb'],
  },
];

export const EMAIL_TEMPLATE_BY_KEY = new Map(EMAIL_TEMPLATES.map((t) => [t.key, t]));
