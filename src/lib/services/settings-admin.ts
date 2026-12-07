import 'server-only';
import { normalizeIban, validBic } from './invoice-logic';
import { db } from '@/lib/db';
import { invalidate } from '@/lib/cache';
import { getSettings, saveSettings, type SettingValue } from '@/lib/settings';
import { SETTING_DEFS, type SettingDef, type SettingGroupId } from '@/lib/settings-defs';
import { EMAIL_TEMPLATE_BY_KEY, type EmailTemplateKey } from '@/lib/email/templates';

/* ───────────── Validierung einzelner Einstellungen (rein, testbar) ───────────── */

export type FieldResult = { skip?: true; remove?: true; value?: SettingValue; error?: string };

const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[a-z]{2,}$/i;

const NUMBER_RANGE: Record<string, [number, number]> = {
  'smtp.port': [1, 65535],
  'privacy.retentionInquiryMonths': [1, 240],
  'privacy.retentionMessageMonths': [1, 240],
  'privacy.retentionEmailLogDays': [1, 3650],
  'privacy.retentionAuditDays': [30, 3650],
};

const REQUIRED_KEYS = new Set(['company.name', 'company.street', 'company.postalCode', 'company.city', 'company.country', 'company.phone', 'company.phoneHref']);

/** https:// oder http://localhost – alles andere ist für öffentliche Adressen nicht zulässig. */
export function isAllowedUrl(value: string): boolean {
  try {
    const u = new URL(value);
    if (u.protocol === 'https:') return !!u.hostname.includes('.') || u.hostname === 'localhost';
    return u.protocol === 'http:' && (u.hostname === 'localhost' || u.hostname === '127.0.0.1');
  } catch {
    return false;
  }
}

export function validateSettingInput(def: SettingDef, raw: unknown, opts: { clear?: boolean } = {}): FieldResult {
  const str = typeof raw === 'string' ? raw.trim() : '';

  if (def.type === 'bool') return { value: raw === 'on' || raw === 'true' };

  if (def.type === 'password') {
    if (opts.clear) return { remove: true };
    if (!str || str === '__SET__') return { skip: true };
    if (str.length > 300) return { error: 'Das Passwort ist zu lang.' };
    return { value: str };
  }

  if (!str) {
    if (REQUIRED_KEYS.has(def.key)) return { error: `${def.label} ist erforderlich.` };
    return { remove: true };
  }

  switch (def.type) {
    case 'email':
      if (str.length > 254 || !EMAIL_RE.test(str)) return { error: 'Bitte geben Sie eine gültige E-Mail-Adresse ein.' };
      return { value: str.toLowerCase() };
    case 'number': {
      const n = Number(str.replace(',', '.'));
      const [min, max] = NUMBER_RANGE[def.key] ?? [0, 1_000_000];
      if (!Number.isInteger(n) || n < min || n > max) return { error: `Bitte eine ganze Zahl zwischen ${min} und ${max} eingeben.` };
      return { value: n };
    }
    case 'select':
      if (!def.options?.some((o) => o.value === str)) return { error: 'Ungültige Auswahl.' };
      return { value: str };
    case 'url': {
      if (!isAllowedUrl(str)) return { error: 'Bitte eine vollständige Adresse mit https:// angeben (lokal: http://localhost).' };
      if (def.key === 'company.domain') {
        const u = new URL(str);
        if (u.pathname !== '/' || u.search || u.hash) return { error: 'Bitte nur die Domain ohne Pfad angeben, z. B. https://www.beispiel.de.' };
        return { value: u.origin };
      }
      if (def.key === 'local.mapsEmbedUrl' && !str.startsWith('https://www.google.com/maps/embed')) {
        return { error: 'Die Embed-URL muss mit https://www.google.com/maps/embed beginnen.' };
      }
      return { value: str };
    }
    default:
      break;
  }

  // Textfelder mit besonderen Formaten
  if (def.key === 'billing.iban') {
    const iban = normalizeIban(str);
    return iban ? { value: iban } : { error: 'Bitte eine gültige IBAN eingeben.' };
  }
  if (def.key === 'billing.bic') {
    const bic = str.toUpperCase();
    return validBic(bic) ? { value: bic } : { error: 'Bitte einen gültigen BIC eingeben.' };
  }
  if (def.key === 'billing.holder' && (str.length > 70 || /[\u0000-\u001f\u007f]/u.test(str))) {
    return { error: 'Bitte einen einzeiligen Kontoinhaber mit höchstens 70 Zeichen eingeben.' };
  }
  if (def.key === 'company.phoneHref' && !/^tel:\+?[0-9]{6,17}$/.test(str)) return { error: 'Format: tel:+491608140656 (nur Ziffern, ggf. mit +).' };
  if (def.key === 'company.postalCode' && !/^\d{5}$/.test(str)) return { error: 'Bitte eine fünfstellige Postleitzahl eingeben.' };
  if ((def.key === 'local.googleVerification' || def.key === 'local.bingVerification') && !/^[\w-]{10,100}$/.test(str)) {
    return { error: 'Nur der Code (Buchstaben, Ziffern, - und _), ohne HTML-Tag.' };
  }
  if (def.key === 'marketing.gtmId' && !/^GTM-[A-Z0-9]{4,12}$/.test(str)) return { error: 'Format: GTM-XXXXXXX' };
  if (def.key === 'marketing.ga4Id' && !/^G-[A-Z0-9]{6,14}$/.test(str)) return { error: 'Format: G-XXXXXXXXXX' };
  if (def.key === 'marketing.adsId' && !/^AW-\d{6,14}$/.test(str)) return { error: 'Format: AW-123456789' };
  if ((def.key === 'marketing.adsFormLabel' || def.key === 'marketing.adsPhoneLabel') && !/^[\w-]{3,40}$/.test(str)) {
    return { error: 'Nur Buchstaben, Ziffern, - und _ (3–40 Zeichen).' };
  }
  if (def.key === 'smtp.host' && !/^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/i.test(str)) return { error: 'Bitte nur den Hostnamen angeben (ohne Protokoll).' };

  const max = def.type === 'textarea' ? 2000 : 300;
  if (str.length > max) return { error: `Der Text ist zu lang (max. ${max} Zeichen).` };
  return { value: str };
}

export type GroupSaveResult = { ok: true; changed: string[] } | { ok: false; fieldErrors: Record<string, string> };

const same = (a: SettingValue | undefined, b: SettingValue | undefined) => (a ?? '') === (b ?? '');

/** Validiert alle Felder einer Gruppe, speichert nur bei fehlerfreier Eingabe und liefert die geänderten Schlüssel (ohne Werte). */
export async function saveSettingsGroup(group: SettingGroupId, raw: Record<string, unknown>): Promise<GroupSaveResult> {
  const defs = SETTING_DEFS.filter((d) => d.group === group);
  const current = await getSettings();
  const errors: Record<string, string> = {};
  const updates: Record<string, SettingValue> = {};
  const removals: string[] = [];
  const changed: string[] = [];

  for (const def of defs) {
    const res = validateSettingInput(def, raw[def.key], { clear: raw[`${def.key}__clear`] === 'on' });
    if (res.error) {
      errors[def.key] = res.error;
      continue;
    }
    if (res.skip) continue;
    if (res.remove) {
      removals.push(def.key);
      if (String(current[def.key] ?? '') !== '' && current[def.key] !== false) changed.push(def.key);
      continue;
    }
    if (def.secret || !same(current[def.key], res.value)) changed.push(def.key);
    updates[def.key] = res.value as SettingValue;
  }

  // Abhängigkeiten
  if (group === 'smtp') {
    const host = updates['smtp.host'];
    const from = updates['smtp.fromAddress'];
    if (host && !from) errors['smtp.fromAddress'] = 'Bei gesetztem SMTP-Host ist eine Absenderadresse erforderlich.';
  }
  if (group === 'marketing' && updates['marketing.enabled'] === true) {
    const hasId = ['marketing.gtmId', 'marketing.ga4Id', 'marketing.adsId'].some((k) => updates[k]);
    if (!hasId) errors['marketing.enabled'] = 'Zum Aktivieren mindestens eine ID (GTM, GA4 oder Google Ads) eintragen.';
  }
  if (Object.keys(errors).length) return { ok: false, fieldErrors: errors };

  if (Object.keys(updates).length) await saveSettings(updates);
  if (removals.length) await db.setting.deleteMany({ where: { key: { in: removals } } });
  // SMTP-Änderung macht den letzten Test ungültig
  if (changed.some((k) => k.startsWith('smtp.'))) await db.setting.deleteMany({ where: { key: 'checklist.smtp_tested' } });
  invalidate('settings:');
  invalidate('company:');
  invalidate('proxy:');
  return { ok: true, changed };
}

/* ───────────── E-Mail-Vorlagen: Platzhalter-Validierung (rein) ───────────── */

const ALWAYS_ALLOWED = ['firma', 'telefon', 'email_firma'];
const REQUIRED_PLACEHOLDERS: Partial<Record<EmailTemplateKey, string[]>> = { password_reset: ['link'] };

export function extractPlaceholders(text: string): string[] {
  const out = new Set<string>();
  for (const m of text.matchAll(/\{\{\s*([a-z_]+)\s*\}\}/gi)) out.add(m[1].toLowerCase());
  return [...out];
}

export function validateTemplateText(key: EmailTemplateKey, subject: string, body: string): { errors: Record<string, string> } {
  const def = EMAIL_TEMPLATE_BY_KEY.get(key);
  const errors: Record<string, string> = {};
  if (!def) return { errors: { _form: 'Unbekannte Vorlage.' } };
  if (!subject.trim()) errors.subject = 'Der Betreff ist erforderlich.';
  else if (subject.length > 200) errors.subject = 'Der Betreff ist zu lang (max. 200 Zeichen).';
  if (!body.trim()) errors.body = 'Der Text ist erforderlich.';
  else if (body.length > 8000) errors.body = 'Der Text ist zu lang (max. 8000 Zeichen).';
  if (errors.subject || errors.body) return { errors };

  const allowed = new Set([...def.placeholders, ...ALWAYS_ALLOWED]);
  const unknownSubject = extractPlaceholders(subject).filter((p) => !allowed.has(p));
  const unknownBody = extractPlaceholders(body).filter((p) => !allowed.has(p));
  if (unknownSubject.length) errors.subject = `Unbekannte Platzhalter: ${unknownSubject.map((p) => `{{${p}}}`).join(', ')}`;
  if (unknownBody.length) errors.body = `Unbekannte Platzhalter: ${unknownBody.map((p) => `{{${p}}}`).join(', ')}`;
  if (subject.includes('{{zusammenfassung}}')) errors.subject = 'Die Zusammenfassung ist im Betreff nicht möglich.';
  const used = new Set([...extractPlaceholders(subject), ...extractPlaceholders(body)]);
  const missing = (REQUIRED_PLACEHOLDERS[key] ?? []).filter((p) => !used.has(p));
  if (missing.length) errors.body = `Pflicht-Platzhalter fehlt: ${missing.map((p) => `{{${p}}}`).join(', ')}`;

  // Buttons dürfen nur auf Platzhalter-Links oder https-Adressen zeigen
  for (const m of body.matchAll(/\[\[button:(.+?)\|(.+?)\]\]/g)) {
    const target = m[2].trim();
    if (!/^\{\{\s*(link|admin_link)\s*\}\}$/.test(target) && !/^https:\/\//.test(target)) {
      errors.body = 'Buttons dürfen nur auf {{link}}, {{admin_link}} oder eine https-Adresse verweisen.';
    }
  }
  return { errors };
}

export function isDefaultTemplate(key: EmailTemplateKey, subject: string, body: string, enabled: boolean): boolean {
  const def = EMAIL_TEMPLATE_BY_KEY.get(key);
  return !!def && def.subject === subject && def.body === body && enabled;
}

/* ───────────── Beispieldaten für die Vorschau ───────────── */

export function emailSampleData(key: EmailTemplateKey, siteUrl: string): { vars: Record<string, string>; summary: [string, string][] } {
  const base = siteUrl || 'https://www.beispiel.de';
  const vars: Record<string, string> = {
    name: 'Max Mustermann',
    betrieb: 'Gasthaus Beispiel',
    anfragenummer: 'ANF-2026-0001',
    angebotsnummer: 'ANG-2026-0001',
    gueltig_bis: '31.12.2026',
    termin: 'Dienstag, 12.05.2026, 09:00 Uhr',
    alter_termin: 'Montag, 11.05.2026, 09:00 Uhr',
    adresse: 'Musterstraße 1, 77886 Lauf',
    menge: 'ca. 100 Liter',
    link: `${base}/admin/passwort-zuruecksetzen/beispiel-token`,
    admin_link: `${base}/admin/anfragen/beispiel`,
    nachricht: 'Guten Tag, wir haben regelmäßig Frittieröl und würden gern ein Angebot erhalten.',
    absender: 'Max Mustermann',
    gueltig_minuten: '60',
  };
  const summary: [string, string][] =
    key === 'pickup_confirmed' || key === 'pickup_changed'
      ? [['Termin', vars.termin], ['Adresse', vars.adresse], ['Geschätzte Menge', vars.menge]]
      : key === 'contact_admin'
        ? [['Nummer', 'MSG-2026-0001'], ['Name', vars.absender], ['E-Mail', 'max@beispiel.de'], ['Nachricht', vars.nachricht]]
        : [
            ['Anfragenummer', vars.anfragenummer],
            ['Betrieb', vars.betrieb],
            ['Ansprechpartner', vars.name],
            ['Telefon', '+49 160 0000000'],
            ['Art des Speiseöls', 'Frittieröl'],
            ['Geschätzte Monatsmenge', '100–200 Liter'],
          ];
  return { vars, summary };
}
