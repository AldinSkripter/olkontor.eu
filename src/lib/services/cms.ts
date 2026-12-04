/** CMS-Logik ohne Server-Abhängigkeiten: Validierung/Sanitizing von Inhaltswerten, Slugs, Landingpage-Guardrails. */
import type { FieldDef, GroupDef } from '@/lib/content/types';

const CTRL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/** Entfernt Steuerzeichen, normalisiert Zeilenumbrüche. */
export function cleanText(s: string, multiline: boolean): string {
  const t = s.replace(/\r\n?/g, '\n').replace(CTRL, '');
  return multiline ? t : t.replace(/\n+/g, ' ');
}

/** Erlaubte Link-Ziele: interner Pfad, https://, mailto:, tel: – niemals javascript:/data:. */
export function isSafeHref(v: string): boolean {
  if (v === '') return true;
  if (/^\/(?!\/)[^\s\\]*$/.test(v)) return true;
  if (/^#[\w-]+$/.test(v)) return true;
  if (/^(mailto|tel):[^\s]+$/i.test(v)) return true;
  if (/^https:\/\//i.test(v)) {
    try {
      const u = new URL(v);
      return !u.username && !u.password;
    } catch {
      return false;
    }
  }
  return false;
}

export function isSafeImageRef(v: string): boolean {
  return v === '' || /^m:[a-z0-9]{20,32}$/i.test(v) || /^\/(?!\/)[A-Za-z0-9\-._~/]+$/.test(v) || /^https:\/\/\S+$/i.test(v);
}

const LIMITS = { text: 500, textarea: 20_000, url: 500, image: 200 } as const;
const ITEM_LIMITS = { text: 400, textarea: 4000 } as const;
const MAX_ITEMS = 60;
const LINK_KEYS = new Set(['href', 'link', 'url']);

export type SanitizeResult = { values: Record<string, unknown>; errors: Record<string, string> };

/**
 * Validiert die vom Browser gesendeten Werte einer Inhaltsgruppe gegen die Registry.
 * Unbekannte Felder werden verworfen, Typen erzwungen, Längen und Link-Ziele geprüft.
 * Die Werte werden später ausschließlich als Text gerendert (kein HTML).
 */
export function sanitizeContentValues(group: GroupDef, input: unknown): SanitizeResult {
  const values: Record<string, unknown> = {};
  const errors: Record<string, string> = {};
  const src = input && typeof input === 'object' ? (input as Record<string, unknown>) : {};

  for (const [key, field] of Object.entries(group.fields) as [string, FieldDef][]) {
    if (!(key in src)) continue;
    const v = src[key];

    if (field.type === 'bool') {
      if (typeof v !== 'boolean') errors[key] = 'Ungültiger Wert.';
      else values[key] = v;
      continue;
    }

    if (field.type === 'items') {
      if (!Array.isArray(v)) {
        errors[key] = 'Ungültige Liste.';
        continue;
      }
      if (v.length > MAX_ITEMS) {
        errors[key] = `Maximal ${MAX_ITEMS} Einträge erlaubt.`;
        continue;
      }
      const out: Record<string, string>[] = [];
      let bad = '';
      v.forEach((row, i) => {
        if (!row || typeof row !== 'object') {
          bad = `Eintrag ${i + 1} ist ungültig.`;
          return;
        }
        const clean: Record<string, string> = {};
        for (const [ik, idef] of Object.entries(field.itemFields)) {
          const raw = (row as Record<string, unknown>)[ik];
          const s = typeof raw === 'string' ? cleanText(raw, idef.type === 'textarea').trim() : '';
          if (s.length > ITEM_LIMITS[idef.type]) bad = `${idef.label} (Eintrag ${i + 1}) ist zu lang (max. ${ITEM_LIMITS[idef.type]} Zeichen).`;
          if (LINK_KEYS.has(ik) && !isSafeHref(s)) bad = `${idef.label} (Eintrag ${i + 1}): nur interne Pfade (/…) oder https://-Adressen erlaubt.`;
          clean[ik] = s;
        }
        // vollständig leere Zeilen verwerfen
        if (Object.values(clean).some((x) => x !== '')) out.push(clean);
      });
      if (bad) errors[key] = bad;
      else values[key] = out;
      continue;
    }

    if (typeof v !== 'string') {
      errors[key] = 'Ungültiger Wert.';
      continue;
    }
    const s = cleanText(v, field.type === 'textarea').trim();
    if (s.length > LIMITS[field.type]) {
      errors[key] = `Zu lang (max. ${LIMITS[field.type]} Zeichen).`;
      continue;
    }
    if (field.type === 'url' && !isSafeHref(s)) {
      errors[key] = 'Nur interne Pfade (/…) oder https://-Adressen erlaubt.';
      continue;
    }
    if (field.type === 'image' && !isSafeImageRef(s)) {
      errors[key] = 'Ungültige Bildreferenz. Bitte ein Bild aus der Medienbibliothek wählen.';
      continue;
    }
    values[key] = s;
  }
  return { values, errors };
}

// ───────────── Slugs & Einsatzgebiete ─────────────

const UMLAUTS: Record<string, string> = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss', Ä: 'ae', Ö: 'oe', Ü: 'ue' };

export function slugify(s: string): string {
  return s
    .replace(/[äöüßÄÖÜ]/g, (c) => UMLAUTS[c])
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const words = (s: string) => s.toLowerCase().replace(/[^a-zäöüß0-9\s]/g, ' ').split(/\s+/).filter(Boolean);

function shingles(s: string, n = 4): Set<string> {
  const w = words(s);
  const out = new Set<string>();
  for (let i = 0; i + n <= w.length; i++) out.add(w.slice(i, i + n).join(' '));
  return out;
}

/** Ähnlichkeit (Jaccard über Wort-4-Gramme), 0–1. */
export function textSimilarity(a: string, b: string): number {
  const sa = shingles(a);
  const sb = shingles(b);
  if (!sa.size || !sb.size) return 0;
  let inter = 0;
  for (const x of sa) if (sb.has(x)) inter++;
  return inter / (sa.size + sb.size - inter);
}

export const LANDING_MIN_CHARS = 300;
export const LANDING_MAX_SIMILARITY = 0.5;

/**
 * Guardrail gegen Doorway-Pages: Eine Landingpage darf nur aktiv sein, wenn das Gebiet bestätigt ist
 * und eigener, ausreichend langer, einzigartiger Inhalt vorliegt.
 */
export function validateLanding(
  area: { confirmed: boolean; landingEnabled: boolean; intro?: string | null; body?: string | null; name: string },
  others: { name: string; intro?: string | null; body?: string | null }[],
): string | null {
  if (!area.landingEnabled) return null;
  if (!area.confirmed) return 'Eine Landingpage kann nur für ein vom Inhaber bestätigtes Einsatzgebiet aktiviert werden.';
  const intro = (area.intro ?? '').trim();
  const body = (area.body ?? '').trim();
  const total = intro.length + body.length;
  if (!body) return 'Für die Landingpage ist ein eigener Haupttext erforderlich.';
  if (total < LANDING_MIN_CHARS) {
    return `Der Inhalt ist zu kurz (${total} von mindestens ${LANDING_MIN_CHARS} Zeichen). Landingpages brauchen echten, eigenen Inhalt.`;
  }
  const mine = `${intro}\n${body}`;
  for (const o of others) {
    const theirs = `${o.intro ?? ''}\n${o.body ?? ''}`;
    if (!theirs.trim()) continue;
    if (theirs.trim().toLowerCase() === mine.trim().toLowerCase() || (o.body ?? '').trim().toLowerCase() === body.toLowerCase()) {
      return `Der Text ist identisch mit dem Gebiet „${o.name}“. Bitte eigenständigen Inhalt schreiben.`;
    }
    if (textSimilarity(mine, theirs) >= LANDING_MAX_SIMILARITY) {
      return `Der Text ist dem Gebiet „${o.name}“ zu ähnlich. Bitte mit eigenen, ortsbezogenen Inhalten formulieren.`;
    }
  }
  return null;
}

// ───────────── SEO-Hinweise ─────────────

export function seoWarnings(title: string, description: string): string[] {
  const w: string[] = [];
  if (!title.trim()) w.push('SEO-Titel fehlt');
  else if (title.length > 60) w.push('Titel länger als 60 Zeichen (wird ggf. gekürzt)');
  else if (title.length < 25) w.push('Titel sehr kurz');
  if (!description.trim()) w.push('Beschreibung fehlt');
  else if (description.length > 160) w.push('Beschreibung länger als 160 Zeichen');
  else if (description.length < 70) w.push('Beschreibung sehr kurz');
  return w;
}
