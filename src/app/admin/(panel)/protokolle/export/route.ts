import { db } from '@/lib/db';
import { getApiUser } from '@/lib/auth/session';
import { audit } from '@/lib/audit';
import { getClientIp } from '@/lib/request';
import { redactMeta, toCsvText } from '@/lib/services/security';

export const dynamic = 'force-dynamic';

const MAX_ROWS = 20_000;

function parseDate(v: string | null, endOfDay = false) {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return undefined;
  const d = new Date(`${v}T${endOfDay ? '23:59:59.999' : '00:00:00'}`);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

/** CSV-Export der Protokolle (nur Administratoren). */
export async function GET(req: Request) {
  const user = await getApiUser();
  if (!user || user.role !== 'ADMIN') return new Response('Nicht berechtigt.', { status: 403 });
  const p = new URL(req.url).searchParams;
  const typ = p.get('typ') === 'fehler' ? 'fehler' : 'audit';
  const from = parseDate(p.get('von'));
  const to = parseDate(p.get('bis'), true);
  const range = from || to ? { createdAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {};
  const aktion = p.get('aktion')?.slice(0, 60) || undefined;
  const benutzer = p.get('benutzer')?.slice(0, 100) || undefined;

  let csv: string;
  if (typ === 'audit') {
    const rows = await db.auditLog.findMany({
      where: { ...range, ...(aktion ? { action: { startsWith: aktion } } : {}), ...(benutzer ? { userEmail: { contains: benutzer, mode: 'insensitive' } } : {}) },
      orderBy: { createdAt: 'desc' },
      take: MAX_ROWS,
    });
    csv = toCsvText(['Zeitpunkt', 'Aktion', 'Benutzer', 'Objekttyp', 'Objekt-ID', 'IP erfasst', 'Details'], rows.map((r) => [r.createdAt, r.action, r.userEmail, r.entityType, r.entityId, r.ip ? 'vorhanden' : '', r.meta ? redactMeta(r.meta) : '']));
  } else {
    const rows = await db.errorLog.findMany({ where: { ...range, ...(aktion ? { scope: { contains: aktion, mode: 'insensitive' } } : {}) }, orderBy: { createdAt: 'desc' }, take: MAX_ROWS });
    csv = toCsvText(['Zeitpunkt', 'Bereich', 'Meldung', 'Details'], rows.map((r) => [r.createdAt, r.scope, r.message, r.meta ? redactMeta(r.meta) : '']));
  }
  await audit({ action: 'logs.exported', userId: user.id, userEmail: user.email, meta: { typ }, ip: await getClientIp() });
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${typ === 'audit' ? 'audit-log' : 'fehlerprotokoll'}-${new Date().toISOString().slice(0, 10)}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
