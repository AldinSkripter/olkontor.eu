/**
 * Definition aller konfigurierbaren Einstellungen (client- und serverseitig nutzbar).
 * Geheime Werte (secret: true) werden verschlüsselt gespeichert und nie an den Browser gesendet.
 */

export type SettingType = 'text' | 'email' | 'url' | 'number' | 'bool' | 'password' | 'select' | 'textarea';

export type SettingDef = {
  key: string;
  label: string;
  type: SettingType;
  group: SettingGroupId;
  help?: string;
  placeholder?: string;
  options?: { value: string; label: string }[];
  secret?: boolean;
  default?: string | number | boolean | null;
};

export type SettingGroupId = 'company' | 'legal' | 'smtp' | 'marketing' | 'privacy' | 'local' | 'maintenance' | 'billing';

export const SETTING_GROUPS: { id: SettingGroupId; title: string; description: string }[] = [
  { id: 'company', title: 'Unternehmen', description: 'Stammdaten, die auf der Website, in E-Mails und Angeboten erscheinen.' },
  { id: 'legal', title: 'Rechtliche Angaben', description: 'Pflichtangaben für Impressum und Geschäftsdokumente. Bitte nur geprüfte Daten eintragen.' },
  { id: 'local', title: 'Lokales SEO & Google', description: 'Google Business Profile, Karten und Öffnungszeiten.' },
  { id: 'billing', title: 'Rechnungen', description: 'Bankverbindung für offene Rechnungen und den SEPA-GiroCode.' },
  { id: 'smtp', title: 'E-Mail (SMTP)', description: 'Versand von Bestätigungen, Benachrichtigungen und Angeboten.' },
  { id: 'marketing', title: 'Marketing & Tracking', description: 'Standardmäßig ausgeschaltet. Aktivierung nur mit eingeholter Einwilligung der Besucher.' },
  { id: 'privacy', title: 'Datenschutz & Aufbewahrung', description: 'Fristen für die automatische Bereinigung personenbezogener Daten.' },
];

export const SETTING_DEFS: SettingDef[] = [
  { key: 'billing.holder', label: 'Kontoinhaber', type: 'text', group: 'billing' },
  { key: 'billing.iban', label: 'IBAN', type: 'text', group: 'billing' },
  { key: 'billing.bic', label: 'BIC', type: 'text', group: 'billing', help: 'Für Konten außerhalb des EWR erforderlich.' },
  // Wartungsmodus (eigene Admin-Seite /admin/wartung)
  { key: 'maintenance.enabled', label: 'Wartungsmodus aktiv', type: 'bool', group: 'maintenance', default: false },
  { key: 'maintenance.title', label: 'Überschrift', type: 'text', group: 'maintenance', default: 'Wir sind bald wieder für Sie da' },
  { key: 'maintenance.message', label: 'Nachricht', type: 'textarea', group: 'maintenance', default: 'Wir führen gerade Wartungsarbeiten an unserer Website durch. Telefonisch und per E-Mail sind wir weiterhin für Sie erreichbar.' },
  { key: 'maintenance.until', label: 'Voraussichtlich wieder online', type: 'text', group: 'maintenance', placeholder: 'z. B. heute, 18:00 Uhr' },
  // Unternehmen
  { key: 'company.name', label: 'Firmenname', type: 'text', group: 'company', default: 'Öl-Kontor' },
  { key: 'company.street', label: 'Straße und Hausnummer', type: 'text', group: 'company', default: 'Steinmauerweg 8' },
  { key: 'company.postalCode', label: 'Postleitzahl', type: 'text', group: 'company', default: '77886' },
  { key: 'company.city', label: 'Ort', type: 'text', group: 'company', default: 'Lauf' },
  { key: 'company.country', label: 'Land', type: 'text', group: 'company', default: 'Deutschland' },
  { key: 'company.phone', label: 'Telefon (Anzeige)', type: 'text', group: 'company', default: '+49 160 8140656' },
  { key: 'company.phoneHref', label: 'Telefon (Link)', type: 'text', group: 'company', default: 'tel:+491608140656', help: 'Format: tel:+49…' },
  { key: 'company.email', label: 'Geschäftliche E-Mail-Adresse', type: 'email', group: 'company', default: 'melisazukic_96@hotmail.com', help: 'Wird nach Eingabe auf Kontaktseite, Impressum und in E-Mails angezeigt.' },
  { key: 'company.domain', label: 'Domain / öffentliche Adresse', type: 'url', group: 'company', placeholder: 'https://www.beispiel.de', help: 'Wird für Canonical-URLs, Sitemap und Open Graph verwendet (alternativ per SITE_URL).' },
  { key: 'company.tagline', label: 'Slogan', type: 'text', group: 'company', default: 'Wert aus jedem Tropfen.' },
  { key: 'company.offerIsFree', label: 'Angebotserstellung ist kostenlos', type: 'bool', group: 'company', default: false, help: 'Nur aktivieren, wenn bestätigt. Steuert, ob „Kostenloses Angebot“ oder „Unverbindliches Angebot“ angezeigt wird.' },
  { key: 'company.openingHours', label: 'Erreichbarkeit / Öffnungszeiten', type: 'textarea', group: 'company', help: 'Leer lassen, solange nicht bestätigt. Beispiel: Mo–Fr 08:00–17:00 Uhr (telefonisch).' },
  { key: 'company.visitable', label: 'Adresse ist für Besucher geöffnet', type: 'bool', group: 'company', default: false, help: 'Standard: nein – die Adresse wird dann nicht als Geschäftsstelle mit Publikumsverkehr dargestellt.' },
  // Rechtlich
  { key: 'legal.ownerName', label: 'Name des Inhabers / Vertretungsberechtigten', type: 'text', group: 'legal', default: 'Melisa Zukic' },
  { key: 'legal.legalForm', label: 'Rechtsform', type: 'text', group: 'legal', placeholder: 'z. B. Einzelunternehmen' },
  { key: 'legal.vatId', label: 'Umsatzsteuer-Identifikationsnummer', type: 'text', group: 'legal', default: 'DE315492978' },
  { key: 'legal.taxNumber', label: 'Steuernummer', type: 'text', group: 'legal', default: '01233/00497', help: 'Wird nur auf Geschäftsdokumenten verwendet, falls erforderlich.' },
  { key: 'legal.smallBusiness', label: 'Kleinunternehmer (§ 19 UStG)', type: 'bool', group: 'legal', default: false },
  { key: 'legal.registerCourt', label: 'Registergericht', type: 'text', group: 'legal', default: 'Amtsgericht Bühl' },
  { key: 'legal.registerNumber', label: 'Handelsregisternummer', type: 'text', group: 'legal' },
  { key: 'legal.documentNote', label: 'Hinweis auf Geschäftsdokumenten (Angebote)', type: 'text', group: 'legal', default: 'Verkauf erfolgt ins Ausland', help: 'Erscheint als „Hinweis“ auf PDF-Angeboten. Leer lassen, wenn nicht benötigt.' },
  { key: 'legal.responsiblePerson', label: 'Verantwortlich für den Inhalt (§ 18 MStV)', type: 'text', group: 'legal', help: 'Falls abweichend vom Inhaber.' },
  { key: 'legal.permits', label: 'Behördliche Zulassungen / Erlaubnisse', type: 'textarea', group: 'legal', help: 'Nur eintragen, wenn tatsächlich vorhanden und bestätigt.' },
  { key: 'legal.hostingProvider', label: 'Hosting-Anbieter (Datenschutz)', type: 'textarea', group: 'legal', default: 'IONOS SE, Elgendorfer Str. 57, 56410 Montabaur, Deutschland', help: 'Name und Anschrift des VPS-/Hosting-Anbieters für die Datenschutzerklärung.' },
  // Lokal
  { key: 'local.googleBusinessUrl', label: 'Google Business Profile URL', type: 'url', group: 'local' },
  { key: 'local.serviceAreaOnly', label: 'Service Area Business (Adresse nicht öffentlich)', type: 'bool', group: 'local', default: true },
  { key: 'local.mapsEnabled', label: 'Google Maps auf Kontaktseite einbinden', type: 'bool', group: 'local', default: false, help: 'Wird nur nach aktiver Zustimmung der Besucher geladen (2-Klick-Lösung).' },
  { key: 'local.mapsEmbedUrl', label: 'Google Maps Embed-URL', type: 'url', group: 'local', help: 'https://www.google.com/maps/embed?…' },
  { key: 'local.googleVerification', label: 'Google Search Console – Verifizierungscode', type: 'text', group: 'local', help: 'Inhalt des meta-Tags google-site-verification.' },
  { key: 'local.bingVerification', label: 'Bing Webmaster Tools – Verifizierungscode', type: 'text', group: 'local', help: 'Inhalt des meta-Tags msvalidate.01.' },
  // SMTP
  { key: 'smtp.host', label: 'SMTP-Host', type: 'text', group: 'smtp', placeholder: 'mail.beispiel.de' },
  { key: 'smtp.port', label: 'SMTP-Port', type: 'number', group: 'smtp', default: 587 },
  { key: 'smtp.security', label: 'Verschlüsselung', type: 'select', group: 'smtp', default: 'starttls', options: [
    { value: 'starttls', label: 'STARTTLS (Port 587)' },
    { value: 'ssl', label: 'SSL/TLS (Port 465)' },
    { value: 'none', label: 'Keine (nicht empfohlen)' },
  ] },
  { key: 'smtp.user', label: 'SMTP-Benutzername', type: 'text', group: 'smtp' },
  { key: 'smtp.password', label: 'SMTP-Passwort', type: 'password', group: 'smtp', secret: true },
  { key: 'smtp.fromName', label: 'Absendername', type: 'text', group: 'smtp', default: 'Öl-Kontor' },
  { key: 'smtp.fromAddress', label: 'Absenderadresse', type: 'email', group: 'smtp' },
  { key: 'smtp.adminRecipient', label: 'Empfängeradresse für Benachrichtigungen', type: 'email', group: 'smtp', default: 'melisazukic_96@hotmail.com', help: 'Neue Anfragen und Kontaktnachrichten werden hierhin gesendet.' },
  // Marketing
  { key: 'marketing.enabled', label: 'Marketing- und Tracking-Funktionen aktivieren', type: 'bool', group: 'marketing', default: false, help: 'Zeigt den Cookie-Banner mit Auswahl und lädt Skripte erst nach Einwilligung.' },
  { key: 'marketing.gtmId', label: 'Google Tag Manager Container-ID', type: 'text', group: 'marketing', placeholder: 'GTM-XXXXXXX' },
  { key: 'marketing.ga4Id', label: 'Google Analytics 4 Mess-ID', type: 'text', group: 'marketing', placeholder: 'G-XXXXXXXXXX' },
  { key: 'marketing.adsId', label: 'Google Ads Conversion-ID', type: 'text', group: 'marketing', placeholder: 'AW-XXXXXXXXX' },
  { key: 'marketing.adsFormLabel', label: 'Conversion-Label: Formular gesendet', type: 'text', group: 'marketing' },
  { key: 'marketing.adsPhoneLabel', label: 'Conversion-Label: Telefonklick', type: 'text', group: 'marketing' },
  // Datenschutz
  { key: 'privacy.retentionInquiryMonths', label: 'Aufbewahrung abgeschlossener Anfragen (Monate)', type: 'number', group: 'privacy', default: 24, help: 'Anfragen mit Status „Erledigt“, „Spam“ oder „Archiviert“ ohne zugehörigen aktiven Kunden.' },
  { key: 'privacy.retentionMessageMonths', label: 'Aufbewahrung von Kontaktnachrichten (Monate)', type: 'number', group: 'privacy', default: 12 },
  { key: 'privacy.retentionEmailLogDays', label: 'Aufbewahrung des E-Mail-Protokolls (Tage)', type: 'number', group: 'privacy', default: 90 },
  { key: 'privacy.retentionAuditDays', label: 'Aufbewahrung des Audit-Logs (Tage)', type: 'number', group: 'privacy', default: 365 },
  { key: 'privacy.consentAlways', label: 'Cookie-Hinweis immer anzeigen', type: 'bool', group: 'privacy', default: true, help: 'Zeigt Cookie-Hinweis und Einstellungsdialog auch dann, wenn aktuell keine Tracking-Dienste oder Karten aktiv sind (gespeichert wird dann nur die Auswahl). Ausgeschaltet erscheint der Hinweis nur bei aktiven Diensten.' },
];

export const SETTING_BY_KEY = new Map(SETTING_DEFS.map((d) => [d.key, d]));
