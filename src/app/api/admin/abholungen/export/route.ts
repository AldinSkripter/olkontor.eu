import { NextResponse } from 'next/server';
import { getApiUser } from '@/lib/auth/session';
import { audit } from '@/lib/audit';
import { allPickups, csvRows } from '@/lib/services/pickups';
import { addDays, parseDayKey, startOfDay, toCsv, todayKey } from '@/lib/services/pickups-logic';
import { PICKUP_STATUS_LABEL } from '@/lib/labels';
import type { PickupStatus } from '@/generated/prisma/enums';

export const dynamic = 'force-dynamic';

/** CSV-Export der Abholungen (UTF-8 mit BOM, Semikolon). Filter wie in der Liste: status, kunde, q, von, bis. */
export async function GET(req: Request) {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ error: 'Nicht angemeldet.' }, { status: 401 });
  const sp = new URL(req.url).searchParams;
  const status = (sp.get('status') ?? '') in PICKUP_STATUS_LABEL ? (sp.get('status') as PickupStatus) : undefined;
  const von = sp.get('von');
  const bis = sp.get('bis');
  const items = await allPickups({
    status,
    customerId: sp.get('kunde') || undefined,
    q: sp.get('q')?.trim() || undefined,
    from: parseDayKey(von) ? startOfDay(von!) : undefined,
    to: parseDayKey(bis) ? startOfDay(addDays(bis!, 1)) : undefined,
  });
  await audit({ action: 'pickup.export', userId: user.id, userEmail: user.email, meta: { rows: items.length } });
  return new NextResponse(toCsv(csvRows(items)), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="abholungen-${todayKey()}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
