import { env } from '@/lib/env';
import { safeEqual } from '@/lib/crypto';
import { audit } from '@/lib/audit';
import { logError } from '@/lib/log';
import { clientIpFrom, ipHash } from '@/lib/request';
import { rateLimit } from '@/lib/rate-limit';
import { runCleanup } from '@/lib/services/privacy';
import { json } from '@/lib/api';

export const dynamic = 'force-dynamic';

async function handle(req: Request) {
  const token = env.cronToken;
  // Ohne CRON_TOKEN ist der Endpunkt vollständig deaktiviert (verrät nichts über seine Existenz)
  if (!token) return json({ ok: false, error: 'Nicht gefunden.' }, 404);

  const ip = clientIpFrom(req.headers);
  if (!(await rateLimit(`cron:${ipHash(ip)}`, 30, 3600)).ok) return json({ ok: false, error: 'Zu viele Anfragen.' }, 429);

  const auth = req.headers.get('authorization') ?? '';
  const given = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!given || !safeEqual(given, token)) {
    await audit({ action: 'cron.unauthorized', ip: ipHash(ip), meta: { path: 'cleanup' } });
    return json({ ok: false, error: 'Nicht autorisiert.' }, 401);
  }

  const dryRun = new URL(req.url).searchParams.get('dryRun') === '1';
  try {
    const report = await runCleanup({ dryRun });
    if (!dryRun) await audit({ action: 'privacy.cleanup', meta: { ...report, trigger: 'cron' } });
    return json({ ok: true, dryRun, report });
  } catch (e) {
    await logError('cron/cleanup', e);
    return json({ ok: false, error: 'Bereinigung fehlgeschlagen.' }, 500);
  }
}

export const GET = handle;
export const POST = handle;
