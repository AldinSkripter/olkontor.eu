import 'server-only';
import { NextResponse } from 'next/server';
import { clientIpFrom, ipHash, sameOrigin } from '@/lib/request';
import { rateLimit } from '@/lib/rate-limit';
import { getSetting } from '@/lib/settings';

export function json(data: unknown, status = 200, headers?: Record<string, string>) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

/** Gemeinsame Schutzprüfungen für öffentliche POST-Endpunkte. Gibt entweder eine Fehlerantwort oder Kontext zurück. */
export async function publicGuard(
  req: Request,
  scope: string,
  limits: { perHour: number; perDay: number },
): Promise<{ error: Response } | { ip: string; ownHost: string }> {
  if ((await getSetting<boolean>('maintenance.enabled')) === true) {
    return { error: json({ ok: false, error: 'Die Website wird gerade gewartet. Bitte rufen Sie uns an oder versuchen Sie es später erneut.' }, 503, { 'Retry-After': '1800' }) };
  }
  if (!sameOrigin(req)) return { error: json({ ok: false, error: 'Ungültige Herkunft der Anfrage.' }, 403) };
  if (!(req.headers.get('content-type') ?? '').includes('application/json')) {
    return { error: json({ ok: false, error: 'Ungültiger Inhaltstyp.' }, 415) };
  }
  const len = Number(req.headers.get('content-length') ?? '0');
  if (len > 30_000) return { error: json({ ok: false, error: 'Die Anfrage ist zu groß.' }, 413) };

  const ip = clientIpFrom(req.headers);
  const key = ipHash(ip);
  const hourly = await rateLimit(`${scope}:h:${key}`, limits.perHour, 3600);
  const daily = await rateLimit(`${scope}:d:${key}`, limits.perDay, 86_400);
  if (!hourly.ok || !daily.ok) {
    const retry = Math.max(hourly.retryAfterSec, daily.retryAfterSec);
    return {
      error: json(
        { ok: false, error: 'Zu viele Anfragen. Bitte versuchen Sie es später erneut oder rufen Sie uns an.' },
        429,
        { 'Retry-After': String(retry) },
      ),
    };
  }
  const ownHost = (req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? '').toLowerCase();
  return { ip, ownHost };
}

/** Zeitschutz: Formulare, die schneller als 2,5 s ausgefüllt wurden oder älter als 24 h sind, gelten als Bot. */
export function looksLikeBot(input: { website?: string; startedAt?: number }): boolean {
  if (input.website) return true;
  if (typeof input.startedAt === 'number') {
    const age = Date.now() - input.startedAt;
    if (age < 2500 || age > 24 * 3600 * 1000) return true;
  }
  return false;
}
