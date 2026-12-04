import 'server-only';
import { db } from './db';
import { cached, invalidate } from './cache';
import { decrypt, encrypt } from './crypto';
import { SETTING_BY_KEY, SETTING_DEFS } from './settings-defs';
import { env } from './env';

export type SettingValue = string | number | boolean | null;
export type SettingsMap = Record<string, SettingValue>;

/** Alle Einstellungen inkl. Standardwerten. Geheime Werte sind entschlüsselt – nur serverseitig verwenden. */
export async function getSettings(): Promise<SettingsMap> {
  return cached('settings:all', 10_000, async () => {
    const rows = await db.setting.findMany();
    const map: SettingsMap = {};
    for (const def of SETTING_DEFS) map[def.key] = def.default ?? (def.type === 'bool' ? false : null);
    for (const row of rows) {
      let v = row.value as SettingValue;
      if (row.secret && typeof v === 'string' && v) {
        try {
          v = decrypt(v);
        } catch {
          v = null; // APP_SECRET geändert – Wert unlesbar
        }
      }
      map[row.key] = v;
    }
    return map;
  });
}

export async function getSetting<T extends SettingValue = string>(key: string): Promise<T | null> {
  const all = await getSettings();
  return (all[key] ?? null) as T | null;
}

export async function saveSettings(values: Record<string, SettingValue>) {
  const ops = Object.entries(values).flatMap(([key, value]) => {
    const def = SETTING_BY_KEY.get(key);
    const isChecklist = key.startsWith('checklist.');
    if (!def && !isChecklist) return [];
    const secret = !!def?.secret;
    const stored = secret && typeof value === 'string' && value ? encrypt(value) : value;
    return [
      db.setting.upsert({
        where: { key },
        create: { key, value: stored as never, secret },
        update: { value: stored as never, secret },
      }),
    ];
  });
  await db.$transaction(ops);
  invalidate('settings:');
  invalidate('company:');
}

/** Für Formulare im Admin: geheime Werte werden maskiert statt ausgegeben. */
export async function getSettingsForAdmin(): Promise<SettingsMap> {
  const all = await getSettings();
  const out: SettingsMap = { ...all };
  for (const def of SETTING_DEFS) {
    if (def.secret) out[def.key] = all[def.key] ? '__SET__' : '';
  }
  return out;
}

const s = (v: SettingValue | undefined) => (typeof v === 'string' && v.trim() ? v.trim() : '');

export type Company = {
  name: string;
  street: string;
  postalCode: string;
  city: string;
  country: string;
  phone: string;
  phoneHref: string;
  email: string;
  tagline: string;
  siteUrl: string;
  offerIsFree: boolean;
  openingHours: string;
  visitable: boolean;
  ownerName: string;
  legalForm: string;
  vatId: string;
  taxNumber: string;
  smallBusiness: boolean;
  registerCourt: string;
  registerNumber: string;
  responsiblePerson: string;
  permits: string;
  documentNote: string;
  hostingProvider: string;
  googleBusinessUrl: string;
  serviceAreaOnly: boolean;
  mapsEnabled: boolean;
  mapsEmbedUrl: string;
  googleVerification: string;
  bingVerification: string;
};

export async function getCompany(): Promise<Company> {
  return cached('company:public', 10_000, async () => {
    const a = await getSettings();
    return {
      name: s(a['company.name']) || 'Öl-Kontor',
      street: s(a['company.street']),
      postalCode: s(a['company.postalCode']),
      city: s(a['company.city']),
      country: s(a['company.country']) || 'Deutschland',
      phone: s(a['company.phone']) || '+49 160 8140656',
      phoneHref: s(a['company.phoneHref']) || 'tel:+491608140656',
      email: s(a['company.email']),
      tagline: s(a['company.tagline']),
      siteUrl: (env.siteUrl || s(a['company.domain'])).replace(/\/+$/, ''),
      offerIsFree: a['company.offerIsFree'] === true,
      openingHours: s(a['company.openingHours']),
      visitable: a['company.visitable'] === true,
      ownerName: s(a['legal.ownerName']),
      legalForm: s(a['legal.legalForm']),
      vatId: s(a['legal.vatId']),
      taxNumber: s(a['legal.taxNumber']),
      smallBusiness: a['legal.smallBusiness'] === true,
      registerCourt: s(a['legal.registerCourt']),
      registerNumber: s(a['legal.registerNumber']),
      responsiblePerson: s(a['legal.responsiblePerson']),
      permits: s(a['legal.permits']),
      documentNote: s(a['legal.documentNote']),
      hostingProvider: s(a['legal.hostingProvider']),
      googleBusinessUrl: s(a['local.googleBusinessUrl']),
      serviceAreaOnly: a['local.serviceAreaOnly'] !== false,
      mapsEnabled: a['local.mapsEnabled'] === true,
      mapsEmbedUrl: s(a['local.mapsEmbedUrl']),
      googleVerification: s(a['local.googleVerification']),
      bingVerification: s(a['local.bingVerification']),
    };
  });
}

export type Marketing = {
  enabled: boolean;
  gtmId: string;
  ga4Id: string;
  adsId: string;
  adsFormLabel: string;
  adsPhoneLabel: string;
};

const ID_PATTERNS = {
  gtmId: /^GTM-[A-Z0-9]{4,12}$/,
  ga4Id: /^G-[A-Z0-9]{6,14}$/,
  adsId: /^AW-\d{6,14}$/,
} as const;

/** Liefert nur formal gültige IDs – schützt vor Skript-Injektion über Einstellungen. */
export async function getMarketing(): Promise<Marketing> {
  return cached('company:marketing', 10_000, async () => {
    const a = await getSettings();
    const pick = (key: keyof typeof ID_PATTERNS) => {
      const v = s(a[`marketing.${key}`]);
      return ID_PATTERNS[key].test(v) ? v : '';
    };
    const label = (k: string) => (/^[\w-]{3,40}$/.test(s(a[k])) ? s(a[k]) : '');
    return {
      enabled: a['marketing.enabled'] === true,
      gtmId: pick('gtmId'),
      ga4Id: pick('ga4Id'),
      adsId: pick('adsId'),
      adsFormLabel: label('marketing.adsFormLabel'),
      adsPhoneLabel: label('marketing.adsPhoneLabel'),
    };
  });
}

/** Pflichtangaben für Geschäftsdokumente (Angebote). Solange unvollständig, ist der Versand gesperrt. */
export async function getDocumentReadiness(): Promise<{ ready: boolean; missing: string[] }> {
  const c = await getCompany();
  const all = await getSettings();
  const missing: string[] = [];
  if (!c.ownerName) missing.push('Name des Inhabers (Einstellungen → Rechtliche Angaben)');
  if (!c.email) missing.push('Geschäftliche E-Mail-Adresse (Einstellungen → Unternehmen)');
  if (!c.vatId && !c.taxNumber && !c.smallBusiness) {
    missing.push('Steuerangabe: USt-IdNr., Steuernummer oder Kleinunternehmer-Status');
  }
  if (!s(all['smtp.host']) || !s(all['smtp.fromAddress'])) missing.push('SMTP-Konfiguration (Einstellungen → E-Mail)');
  return { ready: missing.length === 0, missing };
}

export async function isSmtpConfigured(): Promise<boolean> {
  const a = await getSettings();
  return !!(s(a['smtp.host']) && s(a['smtp.fromAddress']));
}

export { SETTING_DEFS };
