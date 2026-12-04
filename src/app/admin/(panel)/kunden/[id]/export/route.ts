import { NextResponse } from 'next/server';
import { getApiUser } from '@/lib/auth/session';
import { audit } from '@/lib/audit';
import { getClientIp } from '@/lib/request';
import { exportCustomerData } from '@/lib/services/crm';

export const dynamic = 'force-dynamic';

/** DSGVO-Auskunft: alle zu einem Kunden gespeicherten Daten als JSON-Datei. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ error: 'Nicht angemeldet.' }, { status: 401 });
  const { id } = await ctx.params;
  const data = await exportCustomerData(id);
  if (!data) return NextResponse.json({ error: 'Kunde nicht gefunden.' }, { status: 404 });
  await audit({ action: 'customer.export_json', userId: user.id, userEmail: user.email, entityType: 'customer', entityId: id, ip: await getClientIp() });
  const number = (data.kunde as { customerNumber: string }).customerNumber;
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="datenauszug-${number}.json"`,
      'Cache-Control': 'no-store',
    },
  });
}
