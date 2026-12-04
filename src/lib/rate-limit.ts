import 'server-only';
import { db } from './db';

export type RateResult = { ok: boolean; remaining: number; retryAfterSec: number };

/**
 * Festes Zeitfenster, in der Datenbank gespeichert (funktioniert auch bei mehreren Prozessen).
 * `key` enthält Bereich + Kennung, z. B. "inquiry:ip:<hash>".
 */
export async function rateLimit(key: string, limit: number, windowSec: number): Promise<RateResult> {
  const now = new Date();
  const resetAt = new Date(now.getTime() + windowSec * 1000);
  const rows = await db.$queryRaw<{ count: number; resetAt: Date }[]>`
    INSERT INTO "RateLimit" ("key", "count", "resetAt")
    VALUES (${key}, 1, ${resetAt})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."resetAt" <= ${now} THEN 1 ELSE "RateLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimit"."resetAt" <= ${now} THEN ${resetAt} ELSE "RateLimit"."resetAt" END
    RETURNING "count", "resetAt"`;
  const row = rows[0];
  const ok = row.count <= limit;
  return {
    ok,
    remaining: Math.max(0, limit - row.count),
    retryAfterSec: ok ? 0 : Math.max(1, Math.ceil((row.resetAt.getTime() - now.getTime()) / 1000)),
  };
}

export async function resetRateLimit(key: string) {
  await db.rateLimit.deleteMany({ where: { key } });
}

export async function purgeExpiredRateLimits() {
  await db.rateLimit.deleteMany({ where: { resetAt: { lt: new Date() } } });
}
