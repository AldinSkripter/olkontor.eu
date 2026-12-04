/**
 * Reine Aggregationsfunktionen für das Dashboard (ohne Datenbankzugriff – unit-testbar).
 */
import { MONTHLY_VOLUME_ESTIMATE } from '@/lib/labels';
import type { CustomerStatus, MonthlyVolume } from '@/generated/prisma/enums';

const MONTHS_DE = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];

export type MonthBucket = { key: string; label: string; year: number; month: number };

/** Die letzten `n` Kalendermonate bis einschließlich des Monats von `now` (älteste zuerst). */
export function lastMonths(n: number, now = new Date()): MonthBucket[] {
  const out: MonthBucket[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push({
      key: monthKey(d),
      label: `${MONTHS_DE[d.getMonth()]}${d.getMonth() === 0 || i === n - 1 ? ` ${String(d.getFullYear()).slice(2)}` : ''}`,
      year: d.getFullYear(),
      month: d.getMonth(),
    });
  }
  return out;
}

export const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

/** Anzahl pro Monat */
export function countByMonth(dates: Date[], months: MonthBucket[]): number[] {
  const idx = new Map(months.map((m, i) => [m.key, i]));
  const out = months.map(() => 0);
  for (const d of dates) {
    const i = idx.get(monthKey(d));
    if (i !== undefined) out[i]++;
  }
  return out;
}

/** Summe pro Monat (Wert je Eintrag) */
export function sumByMonth(items: { date: Date; value: number }[], months: MonthBucket[]): number[] {
  const idx = new Map(months.map((m, i) => [m.key, i]));
  const out = months.map(() => 0);
  for (const it of items) {
    const i = idx.get(monthKey(it.date));
    if (i !== undefined) out[i] += it.value;
  }
  return out.map((v) => Math.round(v * 10) / 10);
}

/** Kumulierter Verlauf: Bestand vor dem ersten Monat + laufende Summe der Monatswerte */
export function cumulative(perMonth: number[], baseline = 0): number[] {
  let acc = baseline;
  return perMonth.map((v) => (acc += v));
}

/** Status, die als „aktiv“ in die Mengenschätzung eingehen */
export const ACTIVE_STATUSES: CustomerStatus[] = ['AKTIV', 'ANGEBOT_ANGENOMMEN'];
export const INACTIVE_STATUSES: CustomerStatus[] = ['KEIN_INTERESSE', 'ABGELEHNT', 'ARCHIVIERT'];

/** Geschätzte Monatsmenge der Kunden: manuell gepflegter Wert, sonst Mittelwert der Auswahlstufe aus der Anfrage. */
export function estimateMonthlyLiters(customers: { estimatedLiters: number | null; estimatedVolume: MonthlyVolume }[]): number {
  return customers.reduce((sum, c) => sum + (c.estimatedLiters ?? MONTHLY_VOLUME_ESTIMATE[c.estimatedVolume] ?? 0), 0);
}

export function formatLiters(n: number): string {
  return `${new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 }).format(n)} L`;
}

/** Prozentuale Verteilung (für Statusbalken/Donut); Nullwerte werden ausgelassen */
export function distribution<T extends string>(counts: Partial<Record<T, number>>): { key: T; value: number; share: number }[] {
  const entries = (Object.entries(counts) as [T, number][]).filter(([, v]) => v > 0);
  const total = entries.reduce((s, [, v]) => s + v, 0);
  return entries.map(([key, value]) => ({ key, value, share: total ? value / total : 0 }));
}
