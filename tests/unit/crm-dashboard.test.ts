import { describe, expect, it } from 'vitest';
import { countByMonth, cumulative, distribution, estimateMonthlyLiters, formatLiters, lastMonths, monthKey, sumByMonth } from '@/lib/services/dashboard';

describe('lastMonths', () => {
  it('liefert die letzten n Monate, älteste zuerst, über den Jahreswechsel', () => {
    const m = lastMonths(4, new Date(2027, 1, 15)); // Februar 2027
    expect(m.map((x) => x.key)).toEqual(['2026-11', '2026-12', '2027-01', '2027-02']);
    expect(m[2].label).toBe('Jan 27');
  });
  it('liefert 12 Monate', () => {
    expect(lastMonths(12, new Date(2026, 11, 4))).toHaveLength(12);
  });
});

describe('countByMonth / sumByMonth / cumulative', () => {
  const months = lastMonths(3, new Date(2026, 11, 4)); // Okt, Nov, Dez 2026
  it('zählt pro Monat und ignoriert Datum außerhalb des Fensters', () => {
    const dates = [new Date(2026, 9, 1), new Date(2026, 11, 3), new Date(2026, 11, 30), new Date(2025, 0, 1)];
    expect(countByMonth(dates, months)).toEqual([1, 0, 2]);
  });
  it('summiert Werte pro Monat', () => {
    const items = [
      { date: new Date(2026, 10, 5), value: 120.5 },
      { date: new Date(2026, 10, 20), value: 80 },
      { date: new Date(2026, 11, 1), value: 10 },
    ];
    expect(sumByMonth(items, months)).toEqual([0, 200.5, 10]);
  });
  it('kumuliert mit Anfangsbestand', () => {
    expect(cumulative([1, 0, 2], 10)).toEqual([11, 11, 13]);
  });
  it('monthKey formatiert zweistellig', () => {
    expect(monthKey(new Date(2026, 0, 31))).toBe('2026-01');
  });
});

describe('estimateMonthlyLiters', () => {
  it('nutzt manuelle Werte vor der Mengenstufe und 0 bei unbekannt', () => {
    expect(
      estimateMonthlyLiters([
        { estimatedLiters: 300, estimatedVolume: 'V50_100' },
        { estimatedLiters: null, estimatedVolume: 'V50_100' }, // 75
        { estimatedLiters: null, estimatedVolume: 'UNBEKANNT' }, // 0
      ]),
    ).toBe(375);
  });
  it('ist ohne Kunden 0 (keine erfundenen Zahlen)', () => {
    expect(estimateMonthlyLiters([])).toBe(0);
  });
});

describe('distribution / formatLiters', () => {
  it('berechnet Anteile und lässt Nullwerte aus', () => {
    const d = distribution({ A: 3, B: 1, C: 0 });
    expect(d.map((x) => x.key)).toEqual(['A', 'B']);
    expect(d[0].share).toBeCloseTo(0.75);
  });
  it('formatiert Liter deutsch', () => {
    expect(formatLiters(1234.5)).toBe('1.234,5 L');
    expect(formatLiters(0)).toBe('0 L');
  });
});
