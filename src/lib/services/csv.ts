/**
 * CSV-Verarbeitung für den Kunden-Export/-Import (reine Funktionen, ohne Server-Abhängigkeiten – unit-testbar).
 * Format: UTF-8 mit BOM, Semikolon, CRLF (Excel-kompatibel). Schutz vor CSV-Injection (=, +, -, @, Tab, CR).
 */
import { z } from 'zod';
import {
  BUSINESS_TYPE_LABEL,
  CONTAINER_LABEL,
  CUSTOMER_STATUS_LABEL,
  MONTHLY_VOLUME_LABEL,
  PICKUP_PREFERENCE_LABEL,
  SOURCE_LABEL,
} from '@/lib/labels';
import type { BusinessType, ContainerAvailability, CustomerStatus, MonthlyVolume, PickupPreference, SourceCategory } from '@/generated/prisma/enums';

export const CSV_MAX_ROWS = 2000;
export const CSV_MAX_BYTES = 2 * 1024 * 1024;

const FORMULA_START = /^[=+\-@\t\r]/;

/** Einzelnen Wert für die CSV-Ausgabe aufbereiten (inkl. Injection-Schutz für Text). */
export function csvCell(value: unknown, opts: { raw?: boolean } = {}): string {
  if (value === null || value === undefined) return '';
  let s = value instanceof Date ? value.toISOString() : String(value);
  if (!opts.raw && typeof value === 'string' && FORMULA_START.test(s)) s = `'${s}`;
  if (/[";\r\n]/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function toCsv(headers: string[], rows: unknown[][]): string {
  const lines = [headers.map((h) => csvCell(h, { raw: true })).join(';')];
  for (const r of rows) lines.push(r.map((c) => csvCell(c)).join(';'));
  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}

/** Entfernt den Schutz-Apostroph, der beim Export vor Formelzeichen gesetzt wurde. */
export function csvUnescape(s: string): string {
  return /^'[=+\-@\t\r]/.test(s) ? s.slice(1) : s;
}

/** Robuster CSV-Parser (RFC 4180): Anführungszeichen, doppelte Anführungszeichen, Zeilenumbrüche in Feldern. Trennzeichen wird erkannt. */
export function parseCsv(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, '');
  const firstLine = text.split(/\r?\n/, 1)[0] ?? '';
  const count = (c: string) => firstLine.split(c).length - 1;
  const delim = count(';') >= count(',') && count(';') >= count('\t') ? ';' : count('\t') > count(',') ? '\t' : ',';

  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += ch;
    } else if (ch === '"' && field === '') quoted = true;
    else if (ch === delim) {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      field = '';
      if (row.some((c) => c.trim() !== '')) rows.push(row);
      row = [];
    } else field += ch;
  }
  row.push(field);
  if (row.some((c) => c.trim() !== '')) rows.push(row);
  return rows;
}

// ───────────── Spaltendefinition ─────────────

export type CustomerCsvKey =
  | 'customerNumber'
  | 'companyName'
  | 'businessType'
  | 'contactPerson'
  | 'phone'
  | 'email'
  | 'street'
  | 'postalCode'
  | 'city'
  | 'estimatedLiters'
  | 'hasContainer'
  | 'containerCount'
  | 'pickupFrequency'
  | 'agreedTerms'
  | 'internalNotes'
  | 'status'
  | 'sourceCategory'
  | 'lastContactAt'
  | 'nextContactAt'
  | 'createdAt';

export const CUSTOMER_CSV_COLUMNS: { key: CustomerCsvKey; header: string; aliases: string[] }[] = [
  { key: 'customerNumber', header: 'Kundennummer', aliases: ['kundennr', 'kunden-nr', 'nummer'] },
  { key: 'companyName', header: 'Firmenname', aliases: ['firma', 'name', 'unternehmen', 'betrieb', 'name des betriebs'] },
  { key: 'businessType', header: 'Betriebsart', aliases: ['art des betriebs', 'branche', 'typ'] },
  { key: 'contactPerson', header: 'Ansprechpartner', aliases: ['kontakt', 'kontaktperson'] },
  { key: 'phone', header: 'Telefon', aliases: ['telefonnummer', 'tel', 'tel.'] },
  { key: 'email', header: 'E-Mail', aliases: ['email', 'e-mail-adresse', 'mail'] },
  { key: 'street', header: 'Straße', aliases: ['strasse', 'straße und hausnummer', 'adresse'] },
  { key: 'postalCode', header: 'PLZ', aliases: ['postleitzahl'] },
  { key: 'city', header: 'Ort', aliases: ['stadt'] },
  { key: 'estimatedLiters', header: 'Geschätzte Monatsmenge (Liter)', aliases: ['monatsmenge', 'menge', 'liter', 'geschätzte menge'] },
  { key: 'hasContainer', header: 'Sammelbehälter', aliases: ['behälter', 'behaelter'] },
  { key: 'containerCount', header: 'Anzahl Behälter', aliases: ['behälteranzahl', 'anzahl der sammelbehälter'] },
  { key: 'pickupFrequency', header: 'Abholfrequenz', aliases: ['abholung', 'frequenz'] },
  { key: 'agreedTerms', header: 'Vereinbarte Konditionen', aliases: ['konditionen'] },
  { key: 'internalNotes', header: 'Interne Notizen', aliases: ['notizen', 'notiz', 'bemerkung'] },
  { key: 'status', header: 'Status', aliases: ['kundenstatus'] },
  { key: 'sourceCategory', header: 'Quelle', aliases: ['herkunft'] },
  { key: 'lastContactAt', header: 'Letzter Kontakt', aliases: [] },
  { key: 'nextContactAt', header: 'Nächster Kontakt', aliases: [] },
  { key: 'createdAt', header: 'Erstellt am', aliases: ['erstellt', 'erstellungsdatum'] },
];

/** Spalten, die nur im Export vorkommen und beim Import ohne Meldung ignoriert werden */
const EXPORT_ONLY = ['tatsächlich abgeholt (liter)'];

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

/** Ordnet die Kopfzeile den Spalten zu (Überschriften und Aliase, Groß-/Kleinschreibung egal). */
export function mapHeaders(headerRow: string[]): { map: Partial<Record<CustomerCsvKey, number>>; unknown: string[] } {
  const map: Partial<Record<CustomerCsvKey, number>> = {};
  const unknown: string[] = [];
  headerRow.forEach((h, idx) => {
    const n = norm(csvUnescape(h));
    const col = CUSTOMER_CSV_COLUMNS.find((c) => norm(c.header) === n || c.aliases.includes(n) || c.key.toLowerCase() === n);
    if (col && map[col.key] === undefined) map[col.key] = idx;
    else if (n && !EXPORT_ONLY.includes(n)) unknown.push(h.trim());
  });
  return { map, unknown };
}

function enumFromLabel<T extends string>(labels: Record<T, string>, value: string): T | undefined {
  const n = norm(value);
  for (const k of Object.keys(labels) as T[]) {
    if (norm(labels[k]) === n || k.toLowerCase() === n.replace(/[ -]/g, '_')) return k;
  }
  return undefined;
}

const optText = (max: number) => z.string().trim().max(max, `Maximal ${max} Zeichen.`).optional();

const emailRe = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[a-z]{2,}$/i;

export const importRowSchema = z.object({
  customerNumber: optText(30),
  companyName: z.string({ error: 'Firmenname fehlt.' }).trim().min(1, 'Firmenname fehlt.').max(120, 'Firmenname ist zu lang.'),
  businessType: z.string().optional(),
  contactPerson: optText(100),
  phone: z
    .string()
    .trim()
    .max(30, 'Telefonnummer ist zu lang.')
    .optional()
    .refine((v) => !v || (/^\+?[0-9][0-9\s()/.-]{4,}$/.test(v) && v.replace(/\D/g, '').length >= 6), 'Telefonnummer ungültig.'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254)
    .optional()
    .refine((v) => !v || emailRe.test(v), 'E-Mail-Adresse ungültig.'),
  street: optText(120),
  postalCode: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || /^\d{5}$/.test(v), 'PLZ muss fünfstellig sein.'),
  city: optText(80),
  estimatedLiters: z.string().optional(),
  hasContainer: z.string().optional(),
  containerCount: z.string().optional(),
  pickupFrequency: z.string().optional(),
  agreedTerms: optText(2000),
  internalNotes: optText(4000),
  status: z.string().optional(),
  sourceCategory: z.string().optional(),
  lastContactAt: z.string().optional(),
  nextContactAt: z.string().optional(),
  createdAt: z.string().optional(),
});

export type ImportCustomer = {
  companyName: string;
  businessType: BusinessType;
  contactPerson?: string;
  phone?: string;
  email?: string;
  street?: string;
  postalCode?: string;
  city?: string;
  estimatedLiters?: number;
  estimatedVolume: MonthlyVolume;
  hasContainer: ContainerAvailability;
  containerCount?: number;
  pickupFrequency: PickupPreference;
  agreedTerms?: string;
  internalNotes?: string;
  status: CustomerStatus;
  sourceCategory: SourceCategory;
  lastContactAt?: string; // ISO
  nextContactAt?: string; // ISO
};

/** Menge in Liter → Auswahlstufe der Anfrage */
export function volumeFromLiters(l?: number): MonthlyVolume {
  if (l === undefined) return 'UNBEKANNT';
  if (l < 25) return 'UNTER_25';
  if (l < 50) return 'V25_50';
  if (l < 100) return 'V50_100';
  if (l < 200) return 'V100_200';
  if (l <= 500) return 'V200_500';
  return 'UEBER_500';
}

/** Datum in den Formaten TT.MM.JJJJ, JJJJ-MM-TT oder ISO → ISO-String (oder undefined bei Fehler) */
export function parseDateLoose(v?: string): string | undefined | null {
  const s = v?.trim();
  if (!s) return undefined;
  let d: Date | null = null;
  const de = /^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:\s+(\d{1,2}):(\d{2}))?$/.exec(s);
  if (de) d = new Date(Date.UTC(+de[3], +de[2] - 1, +de[1], de[4] ? +de[4] : 0, de[5] ? +de[5] : 0));
  else if (/^\d{4}-\d{2}-\d{2}/.test(s)) d = new Date(s.length === 10 ? `${s}T00:00:00Z` : s);
  if (!d || Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

export type RowError = { line: number; message: string };
export type ParsedRow = { line: number; data: ImportCustomer };

export function parseNumber(v?: string): number | undefined | null {
  const s = v?.trim();
  if (!s) return undefined;
  const n = Number(s.replace(/\./g, '').replace(',', '.').replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? n : null;
}

/** Validiert alle Datenzeilen. `rows[0]` ist die Kopfzeile. Fehlerhafte Zeilen werden gemeldet, gültige zurückgegeben. */
export function validateCustomerRows(rows: string[][]): { valid: ParsedRow[]; errors: RowError[]; fatal?: string; unknownColumns: string[] } {
  if (rows.length === 0) return { valid: [], errors: [], fatal: 'Die Datei ist leer.', unknownColumns: [] };
  const { map, unknown } = mapHeaders(rows[0]);
  if (map.companyName === undefined) {
    return { valid: [], errors: [], fatal: 'Spalte „Firmenname“ fehlt in der Kopfzeile.', unknownColumns: unknown };
  }
  const dataRows = rows.slice(1);
  if (dataRows.length === 0) return { valid: [], errors: [], fatal: 'Die Datei enthält keine Datenzeilen.', unknownColumns: unknown };
  if (dataRows.length > CSV_MAX_ROWS) {
    return { valid: [], errors: [], fatal: `Zu viele Zeilen (${dataRows.length}). Maximal ${CSV_MAX_ROWS} Zeilen pro Import.`, unknownColumns: unknown };
  }

  const valid: ParsedRow[] = [];
  const errors: RowError[] = [];
  dataRows.forEach((cells, i) => {
    const line = i + 2;
    const raw: Record<string, string | undefined> = {};
    for (const [k, idx] of Object.entries(map) as [CustomerCsvKey, number][]) {
      const v = cells[idx];
      raw[k] = v === undefined ? undefined : csvUnescape(v).trim() || undefined;
    }
    const parsed = importRowSchema.safeParse(raw);
    if (!parsed.success) {
      errors.push({ line, message: parsed.error.issues.map((x) => x.message).join(' ') });
      return;
    }
    const p = parsed.data;
    const problems: string[] = [];
    const bt = p.businessType ? enumFromLabel(BUSINESS_TYPE_LABEL, p.businessType) : undefined;
    if (p.businessType && !bt) problems.push(`Betriebsart „${p.businessType}“ unbekannt.`);
    const cont = p.hasContainer ? enumFromLabel(CONTAINER_LABEL, p.hasContainer) : undefined;
    if (p.hasContainer && !cont) problems.push(`Sammelbehälter „${p.hasContainer}“ unbekannt (Ja/Nein/Nicht sicher).`);
    const freq = p.pickupFrequency ? enumFromLabel(PICKUP_PREFERENCE_LABEL, p.pickupFrequency) : undefined;
    if (p.pickupFrequency && !freq) problems.push(`Abholfrequenz „${p.pickupFrequency}“ unbekannt.`);
    const st = p.status ? enumFromLabel(CUSTOMER_STATUS_LABEL, p.status) : undefined;
    if (p.status && !st) problems.push(`Status „${p.status}“ unbekannt.`);
    const src = p.sourceCategory ? enumFromLabel(SOURCE_LABEL, p.sourceCategory) : undefined;
    if (p.sourceCategory && !src) problems.push(`Quelle „${p.sourceCategory}“ unbekannt.`);
    const liters = parseNumber(p.estimatedLiters);
    if (liters === null || (liters !== undefined && (liters < 0 || liters > 10_000_000))) problems.push('Monatsmenge ist keine gültige Zahl.');
    const count = parseNumber(p.containerCount);
    if (count === null || (count !== undefined && (count < 0 || count > 10_000 || !Number.isInteger(count)))) problems.push('Anzahl Behälter ist keine gültige ganze Zahl.');
    const last = parseDateLoose(p.lastContactAt);
    if (last === null) problems.push('„Letzter Kontakt“ hat kein gültiges Datum (TT.MM.JJJJ).');
    const next = parseDateLoose(p.nextContactAt);
    if (next === null) problems.push('„Nächster Kontakt“ hat kein gültiges Datum (TT.MM.JJJJ).');
    if (problems.length) {
      errors.push({ line, message: problems.join(' ') });
      return;
    }
    const litersN = typeof liters === 'number' ? Math.round(liters) : undefined;
    valid.push({
      line,
      data: {
        companyName: p.companyName,
        businessType: bt ?? 'SONSTIGE',
        contactPerson: p.contactPerson,
        phone: p.phone,
        email: p.email,
        street: p.street,
        postalCode: p.postalCode,
        city: p.city,
        estimatedLiters: litersN,
        estimatedVolume: volumeFromLiters(litersN),
        hasContainer: cont ?? 'UNSICHER',
        containerCount: typeof count === 'number' ? count : undefined,
        pickupFrequency: freq ?? 'NACH_VEREINBARUNG',
        agreedTerms: p.agreedTerms,
        internalNotes: p.internalNotes,
        status: st ?? 'NEU',
        sourceCategory: src ?? 'MANUAL',
        lastContactAt: last ?? undefined,
        nextContactAt: next ?? undefined,
      },
    });
  });
  return { valid, errors, unknownColumns: unknown };
}

// ───────────── Duplikate ─────────────

export type DupKey = { email?: string | null; companyName?: string | null; postalCode?: string | null };

const normCompany = (s?: string | null) =>
  (s ?? '')
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]/g, '');

export function dupKeys(k: DupKey): { email?: string; company?: string } {
  const email = k.email?.trim().toLowerCase() || undefined;
  const c = normCompany(k.companyName);
  const company = c && k.postalCode ? `${c}|${k.postalCode.trim()}` : undefined;
  return { email, company };
}

/**
 * Prüft Importzeilen gegen bestehende Kunden und untereinander.
 * Duplikat = gleiche E-Mail ODER gleiche Firma (normalisiert) + PLZ.
 */
export function detectDuplicates(rows: ParsedRow[], existing: DupKey[]): { fresh: ParsedRow[]; duplicates: { line: number; reason: string }[] } {
  const seenEmail = new Set<string>();
  const seenCompany = new Set<string>();
  for (const e of existing) {
    const k = dupKeys(e);
    if (k.email) seenEmail.add(k.email);
    if (k.company) seenCompany.add(k.company);
  }
  const fresh: ParsedRow[] = [];
  const duplicates: { line: number; reason: string }[] = [];
  for (const r of rows) {
    const k = dupKeys(r.data);
    if (k.email && seenEmail.has(k.email)) {
      duplicates.push({ line: r.line, reason: `E-Mail ${k.email} existiert bereits (oder kommt in der Datei doppelt vor).` });
      continue;
    }
    if (k.company && seenCompany.has(k.company)) {
      duplicates.push({ line: r.line, reason: `Firma „${r.data.companyName}“ in ${r.data.postalCode} existiert bereits (oder kommt in der Datei doppelt vor).` });
      continue;
    }
    if (k.email) seenEmail.add(k.email);
    if (k.company) seenCompany.add(k.company);
    fresh.push(r);
  }
  return { fresh, duplicates };
}

/** Schema zur erneuten Prüfung der bestätigten Importdaten (Client liefert JSON zurück) */
export const confirmedRowsSchema = z
  .array(
    z.object({
      line: z.number().int(),
      data: z.object({
        companyName: z.string().trim().min(1).max(120),
        businessType: z.enum(Object.keys(BUSINESS_TYPE_LABEL) as [BusinessType, ...BusinessType[]]),
        contactPerson: z.string().max(100).optional(),
        phone: z.string().max(30).optional(),
        email: z.string().max(254).optional(),
        street: z.string().max(120).optional(),
        postalCode: z.string().regex(/^\d{5}$/).optional(),
        city: z.string().max(80).optional(),
        estimatedLiters: z.number().int().min(0).max(10_000_000).optional(),
        estimatedVolume: z.enum(Object.keys(MONTHLY_VOLUME_LABEL) as [MonthlyVolume, ...MonthlyVolume[]]),
        hasContainer: z.enum(Object.keys(CONTAINER_LABEL) as [ContainerAvailability, ...ContainerAvailability[]]),
        containerCount: z.number().int().min(0).max(10_000).optional(),
        pickupFrequency: z.enum(Object.keys(PICKUP_PREFERENCE_LABEL) as [PickupPreference, ...PickupPreference[]]),
        agreedTerms: z.string().max(2000).optional(),
        internalNotes: z.string().max(4000).optional(),
        status: z.enum(Object.keys(CUSTOMER_STATUS_LABEL) as [CustomerStatus, ...CustomerStatus[]]),
        sourceCategory: z.enum(Object.keys(SOURCE_LABEL) as [SourceCategory, ...SourceCategory[]]),
        lastContactAt: z.string().optional(),
        nextContactAt: z.string().optional(),
      }),
    }),
  )
  .max(CSV_MAX_ROWS);
