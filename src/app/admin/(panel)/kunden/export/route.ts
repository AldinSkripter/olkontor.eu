import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getApiUser } from '@/lib/auth/session';
import { audit } from '@/lib/audit';
import { getClientIp } from '@/lib/request';
import { customerParams, customerWhere } from '@/lib/services/crm';
import { CUSTOMER_CSV_COLUMNS, toCsv } from '@/lib/services/csv';
import { actualLitersByCustomer } from '@/lib/services/crm';
import { BUSINESS_TYPE_LABEL, CONTAINER_LABEL, CUSTOMER_STATUS_LABEL, PICKUP_PREFERENCE_LABEL, SOURCE_LABEL } from '@/lib/labels';

export const dynamic = 'force-dynamic';

const MAX_EXPORT = 50_000;

const ymd = (d?: Date | null) => (d ? new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', year: 'numeric' }).format(d) : '');

/** CSV-Export der Kunden (mit den aktuellen Filtern der Liste). Nur für angemeldete Benutzer. */
export async function GET(req: Request) {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ error: 'Nicht angemeldet.' }, { status: 401 });

  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const p = customerParams(sp);
  const where = { ...customerWhere(p), anonymizedAt: null };
  const customers = await db.customer.findMany({ where, orderBy: { [p.sort]: p.dir }, take: MAX_EXPORT });
  const actual = await actualLitersByCustomer(customers.map((c) => c.id));

  const headers = [...CUSTOMER_CSV_COLUMNS.map((c) => c.header), 'Tatsächlich abgeholt (Liter)'];
  const rows = customers.map((c) => [
    c.customerNumber,
    c.companyName,
    BUSINESS_TYPE_LABEL[c.businessType],
    c.contactPerson,
    c.phone,
    c.email,
    c.street,
    c.postalCode,
    c.city,
    c.estimatedLiters,
    CONTAINER_LABEL[c.hasContainer],
    c.containerCount,
    PICKUP_PREFERENCE_LABEL[c.pickupFrequency],
    c.agreedTerms,
    c.internalNotes,
    CUSTOMER_STATUS_LABEL[c.status],
    SOURCE_LABEL[c.sourceCategory],
    ymd(c.lastContactAt),
    ymd(c.nextContactAt),
    ymd(c.createdAt),
    actual.get(c.id) ?? 0,
  ]);
  await audit({ action: 'customer.export_csv', userId: user.id, userEmail: user.email, entityType: 'customer', meta: { rows: rows.length }, ip: await getClientIp() });

  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse(toCsv(headers, rows), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="kunden-${stamp}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
