import { z } from 'zod';
import { db } from '@/lib/db';
import { json, publicGuard } from '@/lib/api';

export const dynamic = 'force-dynamic';

const schema = z.object({
  type: z.enum(['phone_click']),
  path: z.string().max(200).optional(),
  source: z.enum(['ORGANIC', 'DIRECT', 'GOOGLE_ADS', 'REFERRAL', 'SOCIAL', 'OTHER']).optional(),
});

/** Anonymer Zähler für Telefonklicks (keine Kennung, keine IP, kein Cookie). */
export async function POST(req: Request) {
  const guard = await publicGuard(req, 'track', { perHour: 60, perDay: 200 });
  if ('error' in guard) return guard.error;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ ok: false }, 400);
  await db.conversionEvent.create({
    data: { type: parsed.data.type, path: parsed.data.path, source: parsed.data.source ?? 'DIRECT' },
  });
  return json({ ok: true });
}
