import { z } from 'zod';

/**
 * Reine Hilfsfunktionen für Abholungen (ohne Server-Abhängigkeiten, daher unit-testbar):
 * Zeitzone Europe/Berlin (inkl. Sommerzeit), Kalenderbereiche, Summen, CSV.
 */

export const TZ = 'Europe/Berlin';

export const MONTHS_DE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
export const WEEKDAYS_DE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
export const WEEKDAYS_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

const dtf = new Intl.DateTimeFormat('en-GB', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

export type Parts = { y: number; m: number; d: number; hh: number; mm: number; ss: number };

/** Wanduhr-Bestandteile eines Zeitpunkts in Europe/Berlin */
export function berlinParts(date: Date): Parts {
  const parts = dtf.formatToParts(date);
  const get = (t: string) => Number(parts.find((p) => p.type === t)!.value);
  return { y: get('year'), m: get('month'), d: get('day'), hh: get('hour'), mm: get('minute'), ss: get('second') };
}

function offsetMs(utcMs: number): number {
  const p = berlinParts(new Date(utcMs));
  return Date.UTC(p.y, p.m - 1, p.d, p.hh, p.mm, p.ss) - Math.floor(utcMs / 1000) * 1000;
}

/** Berliner Wanduhrzeit → UTC-Zeitpunkt (Sommerzeit-sicher) */
export function berlinToDate(y: number, m: number, d: number, hh = 0, mm = 0): Date {
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  let t = guess - offsetMs(guess);
  const off2 = offsetMs(t);
  if (off2 !== offsetMs(guess)) t = guess - off2;
  return new Date(t);
}

// ───────────── Tagesschlüssel (YYYY-MM-DD) ─────────────

const pad = (n: number) => String(n).padStart(2, '0');
export const dayKey = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;

export function parseDayKey(s: string | undefined | null): { y: number; m: number; d: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s ?? '');
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const probe = new Date(Date.UTC(y, mo - 1, d));
  if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== mo - 1 || probe.getUTCDate() !== d) return null;
  return { y, m: mo, d };
}

export function addDays(key: string, n: number): string {
  const p = parseDayKey(key)!;
  const t = new Date(Date.UTC(p.y, p.m - 1, p.d + n));
  return dayKey(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}

/** 0 = Montag … 6 = Sonntag */
export function weekdayIndex(key: string): number {
  const p = parseDayKey(key)!;
  return (new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay() + 6) % 7;
}

export function dayKeyOf(date: Date): string {
  const p = berlinParts(date);
  return dayKey(p.y, p.m, p.d);
}

export const todayKey = (now = new Date()) => dayKeyOf(now);

/** Beginn des Berliner Kalendertags als UTC-Zeitpunkt */
export function startOfDay(key: string): Date {
  const p = parseDayKey(key)!;
  return berlinToDate(p.y, p.m, p.d, 0, 0);
}

export function daysInMonth(y: number, m: number) {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

// ───────────── Kalender ─────────────

export type CalendarView = 'tag' | 'woche' | 'monat';

export function parseView(v: string | undefined): CalendarView | null {
  return v === 'tag' || v === 'woche' || v === 'monat' ? v : null;
}

export type CalendarRange = { view: CalendarView; anchor: string; days: string[]; start: Date; end: Date; title: string; monthOf?: number };

export function calendarRange(view: CalendarView, anchor: string): CalendarRange {
  const p = parseDayKey(anchor)!;
  let days: string[];
  if (view === 'tag') days = [anchor];
  else if (view === 'woche') {
    const monday = addDays(anchor, -weekdayIndex(anchor));
    days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  } else {
    const first = dayKey(p.y, p.m, 1);
    const last = dayKey(p.y, p.m, daysInMonth(p.y, p.m));
    const start = addDays(first, -weekdayIndex(first));
    const end = addDays(last, 6 - weekdayIndex(last));
    days = [];
    for (let k = start; k <= end; k = addDays(k, 1)) days.push(k);
  }
  return {
    view,
    anchor,
    days,
    start: startOfDay(days[0]),
    end: startOfDay(addDays(days[days.length - 1], 1)),
    title: calendarTitle(view, anchor, days),
    monthOf: view === 'monat' ? p.m : undefined,
  };
}

function calendarTitle(view: CalendarView, anchor: string, days: string[]): string {
  const p = parseDayKey(anchor)!;
  if (view === 'tag') return formatDayLong(anchor);
  if (view === 'monat') return `${MONTHS_DE[p.m - 1]} ${p.y}`;
  const a = parseDayKey(days[0])!;
  const b = parseDayKey(days[6])!;
  return `${a.d}. ${a.m !== b.m ? MONTHS_DE[a.m - 1] + ' ' : ''}${a.y !== b.y ? a.y + ' ' : ''}– ${b.d}. ${MONTHS_DE[b.m - 1]} ${b.y}`.replace(/\s+/g, ' ');
}

export function shiftAnchor(view: CalendarView, anchor: string, dir: -1 | 1): string {
  if (view === 'tag') return addDays(anchor, dir);
  if (view === 'woche') return addDays(anchor, 7 * dir);
  const p = parseDayKey(anchor)!;
  const t = new Date(Date.UTC(p.y, p.m - 1 + dir, 1));
  return dayKey(t.getUTCFullYear(), t.getUTCMonth() + 1, 1);
}

export function groupByDay<T>(items: T[], getDate: (t: T) => Date): Record<string, T[]> {
  const out: Record<string, T[]> = {};
  for (const it of items) (out[dayKeyOf(getDate(it))] ??= []).push(it);
  for (const k of Object.keys(out)) out[k].sort((a, b) => getDate(a).getTime() - getDate(b).getTime());
  return out;
}

// ───────────── Formatierung ─────────────

const fDate = new Intl.DateTimeFormat('de-DE', { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric' });
const fTime = new Intl.DateTimeFormat('de-DE', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

export const formatDate = (d: Date | null | undefined) => (d ? fDate.format(d) : '');
export const formatTime = (d: Date | null | undefined) => (d ? fTime.format(d) : '');
export const formatDateTime = (d: Date | null | undefined) => (d ? `${formatDate(d)}, ${formatTime(d)} Uhr` : '');

export function formatDayLong(key: string): string {
  const p = parseDayKey(key)!;
  return `${WEEKDAYS_DE[weekdayIndex(key)]}, ${p.d}. ${MONTHS_DE[p.m - 1]} ${p.y}`;
}

export function formatDayShort(key: string): string {
  const p = parseDayKey(key)!;
  return `${WEEKDAYS_SHORT[weekdayIndex(key)]}, ${pad(p.d)}.${pad(p.m)}.`;
}

/** Wert für <input type="datetime-local"> */
export function toInputDateTime(d: Date | null | undefined): string {
  if (!d) return '';
  const p = berlinParts(d);
  return `${dayKey(p.y, p.m, p.d)}T${pad(p.hh)}:${pad(p.mm)}`;
}

/** Wert für <input type="date"> */
export const toInputDate = (d: Date | null | undefined) => (d ? dayKeyOf(d) : '');

export function parseInputDateTime(s: string | undefined | null): Date | null {
  const m = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}):(\d{2})$/.exec((s ?? '').trim());
  if (!m) return null;
  const p = parseDayKey(m[1]);
  const hh = Number(m[2]);
  const mm = Number(m[3]);
  if (!p || hh > 23 || mm > 59) return null;
  return berlinToDate(p.y, p.m, p.d, hh, mm);
}

/** Datum ohne Uhrzeit → 12:00 Uhr Berliner Zeit (verhindert Tagesverschiebungen) */
export function parseInputDate(s: string | undefined | null): Date | null {
  const p = parseDayKey((s ?? '').trim());
  return p ? berlinToDate(p.y, p.m, p.d, 12, 0) : null;
}

export const zDateTime = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} ist erforderlich.`)
    .transform((v, ctx) => {
      const d = parseInputDateTime(v);
      if (!d) ctx.addIssue({ code: 'custom', message: `${label}: Bitte Datum und Uhrzeit angeben.` });
      return d as Date;
    });

export const zOptDate = z
  .string()
  .trim()
  .transform((v, ctx) => {
    if (!v) return undefined;
    const d = parseInputDate(v);
    if (!d) ctx.addIssue({ code: 'custom', message: 'Bitte ein gültiges Datum angeben.' });
    return d ?? undefined;
  });

export const zReqDate = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} ist erforderlich.`)
    .transform((v, ctx) => {
      const d = parseInputDate(v);
      if (!d) ctx.addIssue({ code: 'custom', message: `${label}: Bitte ein gültiges Datum angeben.` });
      return d as Date;
    });

// ───────────── Mengen & Beträge ─────────────

/** Kaufmännisch auf Cent runden (13 signifikante Stellen vor dem Runden, damit 41,475 → 41,48 statt 41,47) */
export const round2 = (n: number) => Math.round(Number((n * 100).toPrecision(13))) / 100;

/** Gesamtsumme = Menge × Preis je Liter, auf Cent gerundet; ohne Angaben undefined */
export function calcTotal(liters: number | null | undefined, pricePerLiter: number | null | undefined): number | undefined {
  if (!liters || !pricePerLiter || liters < 0 || pricePerLiter < 0) return undefined;
  return round2(liters * pricePerLiter);
}

export type PickupLike = { status: string; estimatedLiters: number | null; actualLiters: number | null; totalAmount: number | null };

export function sumPickups(items: PickupLike[]) {
  let estimated = 0;
  let actual = 0;
  let amount = 0;
  let completed = 0;
  for (const p of items) {
    if (p.status === 'STORNIERT') continue;
    estimated += p.estimatedLiters ?? 0;
    if (p.status === 'ABGESCHLOSSEN') {
      completed += 1;
      actual += p.actualLiters ?? 0;
      amount += p.totalAmount ?? 0;
    }
  }
  return { count: items.length, completed, estimated, actual: Math.round(actual * 100) / 100, amount: round2(amount) };
}

export function toNumber(v: { toString(): string } | number | null | undefined): number | null {
  if (v === null || v === undefined) return null;
  const n = typeof v === 'number' ? v : Number(v.toString());
  return Number.isFinite(n) ? n : null;
}

export const formatLiters = (n: number | null | undefined) =>
  n === null || n === undefined ? '–' : `${n.toLocaleString('de-DE', { maximumFractionDigits: 1 })} l`;
export const formatEuro = (n: number | null | undefined) =>
  n === null || n === undefined ? '–' : n.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });

// ───────────── CSV ─────────────

/** Zelle für CSV: Anführungszeichen verdoppeln, Formel-Injection (= + - @ Tab CR) entschärfen */
export function csvCell(value: unknown): string {
  let s = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** UTF-8 mit BOM, Semikolon, CRLF – öffnet in Excel (DE) korrekt */
export function toCsv(rows: unknown[][]): string {
  return '﻿' + rows.map((r) => r.map(csvCell).join(';')).join('\r\n') + '\r\n';
}
