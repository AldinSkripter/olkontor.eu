import { describe, expect, it } from 'vitest';
import {
  addDays, berlinToDate, calcTotal, calendarRange, csvCell, dayKeyOf, formatDateTime, groupByDay, parseDayKey, parseInputDateTime,
  shiftAnchor, startOfDay, sumPickups, toCsv, toInputDateTime, todayKey, weekdayIndex,
} from '@/lib/services/pickups-logic';

describe('Summen', () => {
  it('berechnet Gesamtsumme = Menge × Preis, gerundet auf Cent', () => {
    expect(calcTotal(150, 0.35)).toBe(52.5);
    expect(calcTotal(33.3, 0.333)).toBe(11.09);
    expect(calcTotal(118.5, 0.35)).toBe(41.48); // 41,475 → kaufmännisch aufrunden
    expect(calcTotal(0.1 + 0.2, 1)).toBe(0.3);
    expect(calcTotal(0, 0.3)).toBeUndefined();
    expect(calcTotal(100, undefined)).toBeUndefined();
    expect(calcTotal(-5, 1)).toBeUndefined();
  });

  it('summiert abgeholte Menge nur aus abgeschlossenen, stornierte zählen nicht', () => {
    const s = sumPickups([
      { status: 'ABGESCHLOSSEN', estimatedLiters: 100, actualLiters: 95.5, totalAmount: 30 },
      { status: 'ABGESCHLOSSEN', estimatedLiters: 50, actualLiters: 52, totalAmount: 10.5 },
      { status: 'GEPLANT', estimatedLiters: 200, actualLiters: null, totalAmount: null },
      { status: 'STORNIERT', estimatedLiters: 999, actualLiters: 999, totalAmount: 999 },
    ]);
    expect(s).toEqual({ count: 4, completed: 2, estimated: 350, actual: 147.5, amount: 40.5 });
  });
});

describe('Zeitzone Europe/Berlin und Sommerzeit', () => {
  it('rechnet Wanduhrzeit korrekt in UTC (Winter/Sommer)', () => {
    expect(berlinToDate(2026, 1, 15, 9, 30).toISOString()).toBe('2026-01-15T08:30:00.000Z');
    expect(berlinToDate(2026, 7, 15, 9, 30).toISOString()).toBe('2026-07-15T07:30:00.000Z');
  });

  it('Tagesgrenzen am Umstellungstag (Frühjahr 2026-03-29: 23-Stunden-Tag)', () => {
    expect(startOfDay('2026-03-29').toISOString()).toBe('2026-03-28T23:00:00.000Z');
    expect(startOfDay('2026-03-30').toISOString()).toBe('2026-03-29T22:00:00.000Z');
    expect((startOfDay('2026-03-30').getTime() - startOfDay('2026-03-29').getTime()) / 3_600_000).toBe(23);
  });

  it('Tagesgrenzen am Umstellungstag (Herbst 2026-10-25: 25-Stunden-Tag)', () => {
    expect(startOfDay('2026-10-25').toISOString()).toBe('2026-10-24T22:00:00.000Z');
    expect(startOfDay('2026-10-26').toISOString()).toBe('2026-10-25T23:00:00.000Z');
    expect((startOfDay('2026-10-26').getTime() - startOfDay('2026-10-25').getTime()) / 3_600_000).toBe(25);
  });

  it('ordnet Zeitpunkte dem Berliner Kalendertag zu (auch um Mitternacht)', () => {
    expect(dayKeyOf(new Date('2026-06-30T22:30:00Z'))).toBe('2026-07-01');
    expect(dayKeyOf(new Date('2026-12-31T23:30:00Z'))).toBe('2027-01-01');
    expect(dayKeyOf(new Date('2026-12-31T22:30:00Z'))).toBe('2026-12-31');
    expect(todayKey(new Date('2026-12-04T21:06:00Z'))).toBe('2026-12-04');
  });

  it('Eingabewert (datetime-local) round-trip', () => {
    const d = parseInputDateTime('2026-12-05T09:30')!;
    expect(d.toISOString()).toBe('2026-12-05T08:30:00.000Z');
    expect(toInputDateTime(d)).toBe('2026-12-05T09:30');
    expect(formatDateTime(d)).toBe('05.12.2026, 09:30 Uhr');
    expect(parseInputDateTime('2026-13-05T09:30')).toBeNull();
    expect(parseInputDateTime('2026-12-05T25:00')).toBeNull();
    expect(parseInputDateTime('Quatsch')).toBeNull();
  });
});

describe('Kalender', () => {
  it('Wochentage: Montag = 0', () => {
    expect(weekdayIndex('2026-12-07')).toBe(0); // Montag
    expect(weekdayIndex('2026-12-06')).toBe(6); // Sonntag
  });

  it('prüft Tagesschlüssel streng', () => {
    expect(parseDayKey('2026-02-29')).toBeNull();
    expect(parseDayKey('2028-02-29')).toEqual({ y: 2028, m: 2, d: 29 });
    expect(parseDayKey('2026-1-1')).toBeNull();
  });

  it('Woche beginnt am Montag und hat 7 Tage', () => {
    const r = calendarRange('woche', '2026-12-04'); // Freitag
    expect(r.days[0]).toBe('2026-11-30');
    expect(r.days[6]).toBe('2026-12-06');
    expect(r.title).toBe('30. November – 6. Dezember 2026');
    expect(r.start.toISOString()).toBe('2026-11-29T23:00:00.000Z');
    expect(r.end.toISOString()).toBe('2026-12-06T23:00:00.000Z');
  });

  it('Monatsraster: volle Wochen Mo–So, deckt den ganzen Monat ab', () => {
    const r = calendarRange('monat', '2026-12-15');
    expect(r.days.length % 7).toBe(0);
    expect(r.days[0]).toBe('2026-11-30');
    expect(r.days[r.days.length - 1]).toBe('2027-01-03');
    expect(r.title).toBe('Dezember 2026');
    const feb = calendarRange('monat', '2026-02-10');
    expect(feb.days.length).toBe(35); // Februar 2026 beginnt an einem Sonntag: Mo 26.01. – So 01.03.
    expect(feb.days[0]).toBe('2026-01-26');
  });

  it('Bereich über die Sommerzeitumstellung bleibt lückenlos', () => {
    const r = calendarRange('woche', '2026-03-29');
    expect(r.days).toEqual(['2026-03-23', '2026-03-24', '2026-03-25', '2026-03-26', '2026-03-27', '2026-03-28', '2026-03-29']);
    expect((r.end.getTime() - r.start.getTime()) / 3_600_000).toBe(7 * 24 - 1);
  });

  it('Navigation: Tag/Woche/Monat vor und zurück', () => {
    expect(shiftAnchor('tag', '2026-12-31', 1)).toBe('2027-01-01');
    expect(shiftAnchor('woche', '2026-12-31', -1)).toBe('2026-12-24');
    expect(shiftAnchor('monat', '2026-01-31', 1)).toBe('2026-02-01');
    expect(shiftAnchor('monat', '2026-01-15', -1)).toBe('2025-12-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('gruppiert Termine nach Berliner Tag und sortiert nach Uhrzeit', () => {
    const items = [
      { id: 'b', at: new Date('2026-12-05T10:00:00Z') },
      { id: 'a', at: new Date('2026-12-05T07:00:00Z') },
      { id: 'c', at: new Date('2026-12-05T23:30:00Z') }, // 00:30 am 6.12.
    ];
    const g = groupByDay(items, (i) => i.at);
    expect(g['2026-12-05'].map((i) => i.id)).toEqual(['a', 'b']);
    expect(g['2026-12-06'].map((i) => i.id)).toEqual(['c']);
  });
});

describe('CSV', () => {
  it('entschärft Formel-Injection und maskiert Sonderzeichen', () => {
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell('+49 160')).toBe("'+49 160");
    expect(csvCell('@sum')).toBe("'@sum");
    expect(csvCell('a;b')).toBe('"a;b"');
    expect(csvCell('Zeile1\nZeile2')).toBe('"Zeile1\nZeile2"');
    expect(csvCell(null)).toBe('');
    expect(csvCell(12.5)).toBe('12.5');
  });

  it('beginnt mit BOM, nutzt Semikolon und CRLF', () => {
    const out = toCsv([['A', 'B'], ['ä', '1']]);
    expect(out.startsWith('﻿')).toBe(true);
    expect(out).toBe('﻿A;B\r\nä;1\r\n');
  });
});
