import 'server-only';
import { db } from '@/lib/db';
import { getCompany, getSettings, saveSettings, type Company, type SettingValue, type SettingsMap } from '@/lib/settings';

/* ───────────── Definition der Einrichtungs-Checkliste (Spec 32) ───────────── */

export type ChecklistContext = {
  company: Company;
  settings: SettingsMap;
  confirmedCities: number;
  publishedOilTypes: number;
  adminsWithTotp: number;
  heroPhotoSet: boolean;
  smtpConfigured: boolean;
  smtpTested: boolean;
  marketingConfigured: boolean;
};

export type ChecklistDef = {
  id: string;
  section: string;
  label: string;
  description: string;
  /** true = vor der Veröffentlichung erforderlich */
  required: boolean;
  href?: string;
  /** Automatische Erkennung aus Einstellungen/Datenbank */
  auto?: (c: ChecklistContext) => boolean;
  /** Kann zusätzlich/alternativ manuell bestätigt werden */
  manual: boolean;
  /** Freitextfeld für den bestätigten Wert (z. B. Mindestmenge) */
  valueLabel?: string;
};

export const CHECKLIST: ChecklistDef[] = [
  { id: 'owner', section: 'Unternehmen & Recht', label: 'Name des Inhabers', description: 'Pflichtangabe im Impressum und auf Angeboten.', required: true, href: '/admin/einstellungen?gruppe=legal', auto: (c) => !!c.company.ownerName, manual: false },
  { id: 'email', section: 'Unternehmen & Recht', label: 'Geschäftliche E-Mail-Adresse', description: 'Wird auf Kontaktseite, Impressum und in E-Mails angezeigt.', required: true, href: '/admin/einstellungen?gruppe=company', auto: (c) => !!c.company.email, manual: false },
  { id: 'domain', section: 'Unternehmen & Recht', label: 'Domain', description: 'Für Canonical-URLs, Sitemap und Open Graph (SITE_URL oder Einstellung).', required: true, href: '/admin/einstellungen?gruppe=company', auto: (c) => !!c.company.siteUrl, manual: false },
  { id: 'legal_form', section: 'Unternehmen & Recht', label: 'Rechtsform und Steuerangabe', description: 'Rechtsform sowie USt-IdNr., Steuernummer oder Kleinunternehmer-Status.', required: true, href: '/admin/einstellungen?gruppe=legal', auto: (c) => !!c.company.legalForm && !!(c.company.vatId || c.company.taxNumber || c.company.smallBusiness), manual: false },
  { id: 'register', section: 'Unternehmen & Recht', label: 'Handelsregister (falls eingetragen)', description: 'Nur erforderlich, wenn die Firma im Handelsregister eingetragen ist.', required: false, href: '/admin/einstellungen?gruppe=legal', auto: (c) => !!c.company.registerNumber, manual: true },
  { id: 'legal_review', section: 'Unternehmen & Recht', label: 'Impressum und Datenschutzerklärung rechtlich geprüft', description: 'Die Texte sind Entwürfe und müssen vor der Veröffentlichung geprüft werden.', required: true, href: '/admin/inhalte', manual: true },

  { id: 'areas', section: 'Angebot & Konditionen', label: 'Einsatzgebiete bestätigt', description: 'Mindestens eine Stadt/Region als „bestätigt“ markieren. Nur bestätigte Gebiete werden angezeigt.', required: true, href: '/admin/einsatzgebiete', auto: (c) => c.confirmedCities >= 1, manual: false },
  { id: 'oils', section: 'Angebot & Konditionen', label: 'Angenommene Ölarten bestätigt', description: 'Liste der Ölarten prüfen und anpassen.', required: true, href: '/admin/leistungen', manual: true },
  { id: 'min_qty', section: 'Angebot & Konditionen', label: 'Mindestabholmenge', description: 'Gibt es eine Mindestmenge? Danach FAQ-Antwort anpassen.', required: true, href: '/admin/faq', manual: true, valueLabel: 'Mindestmenge (z. B. „ab 50 Liter“ oder „keine“)' },
  { id: 'terms', section: 'Angebot & Konditionen', label: 'Ankaufskonditionen', description: 'Grundsätze der Preisfindung und Bedingungen für den Ankauf.', required: true, href: '/admin/faq', manual: true, valueLabel: 'Kurzbeschreibung der Konditionen' },
  { id: 'payment', section: 'Angebot & Konditionen', label: 'Zahlungsart', description: 'Wie wird das abgeholte Öl bezahlt (Überweisung, bar, Gutschrift)?', required: true, manual: true, valueLabel: 'Zahlungsart' },
  { id: 'containers', section: 'Angebot & Konditionen', label: 'Verfügbarkeit von Fässern und Behältern', description: 'Werden Sammelbehälter bereitgestellt? Danach FAQ anpassen.', required: true, href: '/admin/faq', manual: true, valueLabel: 'Verfügbarkeit' },
  { id: 'placement', section: 'Angebot & Konditionen', label: 'Bedingungen für das Aufstellen von Behältern', description: 'Nur relevant, wenn Behälter gestellt werden.', required: false, manual: true, valueLabel: 'Bedingungen' },
  { id: 'hours', section: 'Angebot & Konditionen', label: 'Erreichbarkeit / Öffnungszeiten', description: 'Leer lassen ist zulässig; dann hier bewusst „bestätigen“.', required: false, href: '/admin/einstellungen?gruppe=company', auto: (c) => !!c.company.openingHours, manual: true },
  { id: 'offer_free', section: 'Angebot & Konditionen', label: 'Ist die Angebotserstellung kostenlos?', description: 'Steuert „Kostenloses“ vs. „Unverbindliches“ Angebot. Nur bei bestätigter Kostenfreiheit aktivieren.', required: true, href: '/admin/einstellungen?gruppe=company', manual: true, valueLabel: 'Entscheidung (kostenlos / unverbindlich)' },

  { id: 'smtp', section: 'Technik & Betrieb', label: 'SMTP konfiguriert und getestet', description: 'Ohne E-Mail-Versand erhalten weder Sie noch Kunden Benachrichtigungen (Anfragen bleiben trotzdem gespeichert).', required: true, href: '/admin/einstellungen?gruppe=smtp', auto: (c) => c.smtpConfigured && c.smtpTested, manual: false },
  { id: 'twofa', section: 'Technik & Betrieb', label: 'Zwei-Faktor-Authentifizierung für Administratoren', description: 'Empfohlen für alle Admin-Konten.', required: true, href: '/admin/sicherheit', auto: (c) => c.adminsWithTotp >= 1, manual: false },
  { id: 'backup', section: 'Technik & Betrieb', label: 'Backup eingerichtet und Wiederherstellung geprüft', description: 'Datenbank- und Medien-Backup per Plesk-Scheduler (siehe docs/BACKUP-RESTORE.md).', required: true, manual: true, valueLabel: 'Rhythmus / Ablageort' },
  { id: 'photos', section: 'Technik & Betrieb', label: 'Echte Firmenfotos hinterlegt', description: 'Eigene Fotos der Firma (keine Stock-Fotos als „echt“ ausgeben).', required: false, href: '/admin/medien', auto: (c) => c.heroPhotoSet, manual: true },

  { id: 'gbp', section: 'Marketing & Sichtbarkeit', label: 'Google Business Profile verknüpft', description: 'URL des Profils eintragen (Service Area Business ohne öffentliche Adresse möglich).', required: false, href: '/admin/einstellungen?gruppe=local', auto: (c) => !!c.company.googleBusinessUrl, manual: true },
  { id: 'tracking', section: 'Marketing & Sichtbarkeit', label: 'Entscheidung zu Cookies und Tracking', description: 'Marketing bleibt standardmäßig aus. Entweder bewusst ausgeschaltet lassen (bestätigen) oder konfigurieren.', required: true, href: '/admin/marketing', auto: (c) => c.marketingConfigured, manual: true },
];

export type ChecklistRecord = { done?: boolean; value?: string; note?: string; at?: string };

export type ChecklistItem = ChecklistDef & {
  done: boolean;
  source: 'auto' | 'manual' | 'open';
  value: string;
  note: string;
  manualDone: boolean;
};

export type ChecklistSummary = {
  total: number;
  done: number;
  requiredTotal: number;
  requiredDone: number;
  percent: number;
  requiredPercent: number;
  readyToPublish: boolean;
};

/** Rein: bestimmt den Status jedes Punkts aus Kontext und gespeicherten manuellen Bestätigungen. */
export function evaluateChecklist(ctx: ChecklistContext, records: Record<string, ChecklistRecord | undefined>, defs: ChecklistDef[] = CHECKLIST): ChecklistItem[] {
  return defs.map((def) => {
    const rec = records[def.id] ?? {};
    const auto = def.auto ? def.auto(ctx) : false;
    const manualDone = def.manual && rec.done === true;
    const done = auto || manualDone;
    return { ...def, done, source: auto ? 'auto' : manualDone ? 'manual' : 'open', value: rec.value ?? '', note: rec.note ?? '', manualDone };
  });
}

export function summarizeChecklist(items: ChecklistItem[]): ChecklistSummary {
  const required = items.filter((i) => i.required);
  const done = items.filter((i) => i.done).length;
  const requiredDone = required.filter((i) => i.done).length;
  const pct = (a: number, b: number) => (b === 0 ? 100 : Math.round((a / b) * 100));
  return {
    total: items.length,
    done,
    requiredTotal: required.length,
    requiredDone,
    percent: pct(done, items.length),
    requiredPercent: pct(requiredDone, required.length),
    readyToPublish: requiredDone === required.length,
  };
}

/* ───────────── Datenzugriff ───────────── */

function asRecord(v: SettingValue | undefined): ChecklistRecord | undefined {
  return v && typeof v === 'object' ? (v as unknown as ChecklistRecord) : undefined;
}

export async function loadChecklist(): Promise<{ items: ChecklistItem[]; summary: ChecklistSummary }> {
  const [settings, company, confirmedCities, publishedOilTypes, adminsWithTotp, hero] = await Promise.all([
    getSettings(),
    getCompany(),
    db.serviceArea.count({ where: { confirmed: true, kind: 'CITY' } }),
    db.oilType.count({ where: { published: true } }),
    db.user.count({ where: { active: true, role: 'ADMIN', totpEnabled: true } }),
    db.contentEntry.findUnique({ where: { key: 'home.hero' } }),
  ]);
  const photo = (hero?.published as { photo?: string } | null)?.photo;
  const str = (k: string) => (typeof settings[k] === 'string' ? (settings[k] as string).trim() : '');
  const ctx: ChecklistContext = {
    company,
    settings,
    confirmedCities,
    publishedOilTypes,
    adminsWithTotp,
    heroPhotoSet: !!photo,
    smtpConfigured: !!(str('smtp.host') && str('smtp.fromAddress')),
    smtpTested: asRecord(settings['checklist.smtp_tested'])?.done === true,
    marketingConfigured: settings['marketing.enabled'] === true && !!(str('marketing.gtmId') || str('marketing.ga4Id') || str('marketing.adsId')),
  };
  const records: Record<string, ChecklistRecord | undefined> = {};
  for (const def of CHECKLIST) records[def.id] = asRecord(settings[`checklist.${def.id}`]);
  const items = evaluateChecklist(ctx, records);
  return { items, summary: summarizeChecklist(items) };
}

/** Kurzfassung für das Dashboard. */
export async function getSetupProgress(): Promise<ChecklistSummary> {
  return (await loadChecklist()).summary;
}

export async function saveChecklistRecord(id: string, rec: { done: boolean; value?: string; note?: string }) {
  const def = CHECKLIST.find((d) => d.id === id);
  if (!def || !def.manual) throw new Error('Dieser Punkt kann nicht manuell bestätigt werden.');
  const record: ChecklistRecord = {
    done: rec.done,
    value: rec.value?.trim().slice(0, 500) || undefined,
    note: rec.note?.trim().slice(0, 1000) || undefined,
    at: new Date().toISOString(),
  };
  await saveSettings({ [`checklist.${id}`]: record as unknown as SettingValue });
}

/** Markiert den SMTP-Test als erfolgreich bzw. zurückgesetzt (wird bei Änderung der SMTP-Daten zurückgesetzt). */
export async function markSmtpTested(ok: boolean) {
  await saveSettings({ 'checklist.smtp_tested': { done: ok, at: new Date().toISOString() } as unknown as SettingValue });
}
