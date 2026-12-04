const TZ = 'Europe/Berlin';
const dateFmt = new Intl.DateTimeFormat('de-DE', { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric' });
const dateTimeFmt = new Intl.DateTimeFormat('de-DE', { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export const fmtDate = (d?: Date | null) => (d ? dateFmt.format(d) : '–');
export const fmtDateTime = (d?: Date | null) => (d ? dateTimeFmt.format(d) : '–');
export const fmtLiters = (n?: number | null) => (n === null || n === undefined ? '–' : `${new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 }).format(n)} L`);

/** Wert für <input type="date"> / datetime-local in Berliner Zeit */
export function toInputDate(d?: Date | null) {
  if (!d) return '';
  const p = new Intl.DateTimeFormat('sv-SE', { timeZone: TZ }).format(d); // YYYY-MM-DD
  return p;
}
export function toInputDateTime(d?: Date | null) {
  if (!d) return '';
  const s = new Intl.DateTimeFormat('sv-SE', { timeZone: TZ, dateStyle: 'short', timeStyle: 'short' }).format(d); // YYYY-MM-DD HH:mm
  return s.replace(' ', 'T');
}

function berlinOffsetMinutes(utcMs: number): number {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(new Date(utcMs));
  const get = (t: string) => Number(parts.find((p) => p.type === t)!.value);
  return (Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute')) - utcMs) / 60000;
}

/** Ortszeit Europe/Berlin → Date, unabhängig von der Zeitzone des Servers (inkl. Sommerzeit) */
export function berlinToDate(y: number, mo: number, d: number, h = 0, mi = 0, ms = 0): Date {
  const guess = Date.UTC(y, mo - 1, d, h, mi, 0, ms);
  const off = berlinOffsetMinutes(guess);
  let t = guess - off * 60000;
  const off2 = berlinOffsetMinutes(t);
  if (off2 !== off) t = guess - off2 * 60000;
  return new Date(t);
}

/** Eingabe „YYYY-MM-DD“ → Date (Berliner Zeit, 00:00 bzw. Tagesende) */
export function fromInputDate(s?: string | null, end = false): Date | undefined {
  const m = s && /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return undefined;
  return end ? berlinToDate(+m[1], +m[2], +m[3], 23, 59, 999) : berlinToDate(+m[1], +m[2], +m[3], 0, 0);
}

/** Eingabe „YYYY-MM-DDTHH:mm“ → Date (Berliner Zeit) */
export function fromInputDateTime(s?: string | null): Date | undefined {
  const m = s && /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(s);
  if (!m) return undefined;
  return berlinToDate(+m[1], +m[2], +m[3], +m[4], +m[5]);
}
