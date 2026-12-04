import 'server-only';
import { db } from '@/lib/db';
import { env } from '@/lib/env';
import { createHash } from 'node:crypto';

/* ───────────── Reine Hilfsfunktionen (testbar) ───────────── */

/** IP-Adresse für die Anzeige kürzen (Datensparsamkeit): letztes IPv4-Oktett bzw. Rest von IPv6 maskieren. */
export function maskIp(ip?: string | null): string {
  if (!ip) return '–';
  if (ip === 'unknown') return 'unbekannt';
  if (ip.includes(':')) {
    const parts = ip.split(':').filter(Boolean);
    return `${parts.slice(0, 3).join(':')}:…`;
  }
  const o = ip.split('.');
  return o.length === 4 ? `${o[0]}.${o[1]}.${o[2]}.xxx` : ip;
}

/** Sehr einfache Browser-/Betriebssystem-Erkennung für die Sitzungsliste. */
export function describeUserAgent(ua?: string | null): string {
  if (!ua) return 'Unbekanntes Gerät';
  const browser = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  const os = /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'unbekanntes System';
  return `${browser} auf ${os}`;
}

/** Darf der Zielbenutzer deaktiviert/herabgestuft werden, ohne dass kein aktiver Administrator übrig bleibt? */
export function wouldLeaveNoAdmin(users: { id: string; role: string; active: boolean }[], targetId: string): boolean {
  const remaining = users.filter((u) => u.id !== targetId && u.role === 'ADMIN' && u.active);
  return remaining.length === 0;
}

const SENSITIVE_KEY = /pass|secret|token|authorization|cookie|hash|key|totp|recovery/i;

/** Entfernt geheime Werte aus Metadaten, bevor sie angezeigt werden. */
export function redactMeta(value: unknown, depth = 0): unknown {
  if (depth > 5) return '…';
  if (Array.isArray(value)) return value.slice(0, 50).map((v) => redactMeta(v, depth + 1));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, SENSITIVE_KEY.test(k) ? '[verborgen]' : redactMeta(v, depth + 1)]));
  }
  if (typeof value === 'string' && value.length > 500) return value.slice(0, 500) + '…';
  return value;
}

/** CSV-Zelle mit Schutz vor Formel-Injektion (=, +, -, @) und korrektem Quoting. */
export function csvCell(v: unknown): string {
  let s = v === null || v === undefined ? '' : v instanceof Date ? v.toISOString() : typeof v === 'object' ? JSON.stringify(v) : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsvText(header: string[], rows: unknown[][]): string {
  // Excel-freundlich: BOM + Semikolon
  return String.fromCharCode(0xfeff) + [header, ...rows].map((r) => r.map(csvCell).join(';')).join('\r\n') + '\r\n';
}

/* ───────────── Sicherheitsstatus ───────────── */

export type SecurityCheck = { id: string; label: string; ok: boolean; detail: string };

export async function getSecurityStatus(opts: { forwardedProto?: string | null; currentUserTotp: boolean }): Promise<SecurityCheck[]> {
  const secretOk = (process.env.APP_SECRET ?? '').length >= 32;
  const httpsOk = env.siteUrl ? env.siteUrl.startsWith('https://') : opts.forwardedProto === 'https';
  const [adminsTotal, adminsTotp] = await Promise.all([
    db.user.count({ where: { role: 'ADMIN', active: true } }),
    db.user.count({ where: { role: 'ADMIN', active: true, totpEnabled: true } }),
  ]);
  return [
    { id: 'https', label: 'HTTPS', ok: httpsOk, detail: httpsOk ? 'Die Website wird über HTTPS ausgeliefert.' : 'SITE_URL beginnt nicht mit https:// bzw. kein HTTPS erkannt. In Plesk SSL/TLS aktivieren (siehe docs).' },
    { id: 'secret', label: 'APP_SECRET', ok: secretOk, detail: secretOk ? 'Geheimer Schlüssel gesetzt (mind. 32 Zeichen).' : 'APP_SECRET fehlt oder ist zu kurz.' },
    { id: 'own2fa', label: '2FA für Ihr Konto', ok: opts.currentUserTotp, detail: opts.currentUserTotp ? 'Aktiv.' : 'Nicht aktiv – dringend empfohlen.' },
    { id: 'admins2fa', label: '2FA aller Administratoren', ok: adminsTotal > 0 && adminsTotal === adminsTotp, detail: `${adminsTotp} von ${adminsTotal} Administrator(en) mit 2FA.` },
    { id: 'cron', label: 'Bereinigungsauftrag (CRON_TOKEN)', ok: !!env.cronToken, detail: env.cronToken ? 'Cron-Endpunkt ist aktiviert.' : 'CRON_TOKEN ist leer – automatische Bereinigung deaktiviert (manuell unter Datenschutz möglich).' },
  ];
}

export const fingerprint = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 8);
