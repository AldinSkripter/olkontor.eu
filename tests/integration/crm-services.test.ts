import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import { eraseCustomer, exportCustomerData, getCustomerDetail, importCustomers, listCustomers, customerParams } from '@/lib/services/crm';
import { nextCustomerNumber, nextPickupNumber } from '@/lib/numbers';

const tag = `crmtest${Date.now()}`;
const createdIds: string[] = [];

async function makeCustomer(extra: Partial<Parameters<typeof db.customer.create>[0]['data']> = {}) {
  const c = await db.customer.create({
    data: {
      customerNumber: await nextCustomerNumber(),
      companyName: `Test ${tag} ${createdIds.length}`,
      email: `${tag}-${createdIds.length}@example.com`,
      phone: '+49 160 8140656',
      contactPerson: 'Erika',
      street: 'Weg 1',
      postalCode: '77855',
      city: 'Achern',
      ...extra,
    },
  });
  createdIds.push(c.id);
  return c;
}

afterAll(async () => {
  await db.pickup.deleteMany({ where: { customerId: { in: createdIds } } });
  await db.customer.deleteMany({ where: { id: { in: createdIds } } });
  await db.customer.deleteMany({ where: { companyName: { contains: tag } } });
});

describe('CRM-Services (echte Datenbank)', () => {
  beforeAll(async () => {
    await db.$queryRaw`SELECT 1`;
  });

  it('DSGVO: Kunde ohne Abholungen/Angebote wird vollständig gelöscht (inkl. Anfragen, Nachrichten, Protokoll)', async () => {
    const c = await makeCustomer();
    const inq = await db.inquiry.create({
      data: {
        requestNumber: `T-${tag}-1`, customerId: c.id, companyName: c.companyName, businessType: 'RESTAURANT', contactPerson: 'Erika', phone: '123456',
        email: c.email!, postalCode: '77855', city: 'Achern', street: 'Weg 1', oilType: 'Frittieröl', monthlyVolume: 'V50_100', hasContainer: 'JA',
        pickupPreference: 'EINMALIG', privacyAcceptedAt: new Date(),
      },
    });
    await db.contactMessage.create({ data: { messageNumber: `M-${tag}-1`, customerId: c.id, name: 'Erika', email: c.email!, message: 'Hallo', privacyAcceptedAt: new Date() } });
    await db.emailLog.create({ data: { template: 'inquiry_received', toAddress: c.email!, subject: 'x', html: 'x', text: 'x', relatedType: 'inquiry', relatedId: inq.id } });

    const exp = await exportCustomerData(c.id);
    expect(exp?.anfragen).toHaveLength(1);
    expect(JSON.stringify(exp)).not.toContain('ipHash');

    expect(await eraseCustomer(c.id)).toBe('deleted');
    expect(await db.customer.findUnique({ where: { id: c.id } })).toBeNull();
    expect(await db.inquiry.count({ where: { id: inq.id } })).toBe(0);
    expect(await db.contactMessage.count({ where: { messageNumber: `M-${tag}-1` } })).toBe(0);
    expect(await db.emailLog.count({ where: { toAddress: c.email! } })).toBe(0);
  });

  it('DSGVO: Kunde mit Abholung wird anonymisiert, Abholung bleibt erhalten', async () => {
    const c = await makeCustomer({ internalNotes: 'geheim', agreedTerms: 'x' });
    await db.customerNote.create({ data: { customerId: c.id, body: 'Notiz' } });
    await db.communication.create({ data: { customerId: c.id, type: 'TELEFON', subject: 'Anruf' } });
    const p = await db.pickup.create({
      data: { pickupNumber: await nextPickupNumber(), customerId: c.id, scheduledAt: new Date(), status: 'ABGESCHLOSSEN', actualLiters: 80 },
    });
    expect(await eraseCustomer(c.id)).toBe('anonymized');
    const after = await db.customer.findUnique({ where: { id: c.id } });
    expect(after).toMatchObject({ contactPerson: null, phone: null, email: null, street: null, city: null, internalNotes: null, status: 'ARCHIVIERT' });
    expect(after?.anonymizedAt).toBeInstanceOf(Date);
    expect(after?.companyName).toContain('Anonymisiert');
    expect(await db.customerNote.count({ where: { customerId: c.id } })).toBe(0);
    expect(await db.communication.count({ where: { customerId: c.id } })).toBe(0);
    expect(await db.pickup.count({ where: { id: p.id } })).toBe(1);
  });

  it('Kundendetail: tatsächliche Menge = Summe abgeschlossener Abholungen', async () => {
    const c = await makeCustomer();
    for (const [liters, status] of [[100, 'ABGESCHLOSSEN'], [50.5, 'ABGESCHLOSSEN'], [999, 'GEPLANT'], [999, 'STORNIERT']] as const) {
      await db.pickup.create({
        data: { pickupNumber: await nextPickupNumber(), customerId: c.id, scheduledAt: new Date(Date.now() + (status === 'GEPLANT' ? 86_400_000 : -86_400_000)), status, actualLiters: liters },
      });
    }
    const d = await getCustomerDetail(c.id);
    expect(d?.actualLiters).toBeCloseTo(150.5);
    expect(d?.nextPickupAt).toBeInstanceOf(Date);
  });

  it('Import legt Kunden mit Nummer, Mengenstufe und Datum an; Liste filtert und paginiert', async () => {
    const n = await importCustomers([
      {
        line: 2,
        data: { companyName: `Import ${tag}`, businessType: 'HOTEL', estimatedLiters: 300, estimatedVolume: 'V200_500', hasContainer: 'JA', pickupFrequency: 'REGELMAESSIG', status: 'KONTAKTIERT', sourceCategory: 'MANUAL', lastContactAt: '2026-11-03T00:00:00.000Z', city: 'Offenburg', postalCode: '77652' },
      },
    ]);
    expect(n).toBe(1);
    const res = await listCustomers(customerParams({ q: `Import ${tag}`, status: 'KONTAKTIERT', art: 'HOTEL' }));
    expect(res.total).toBe(1);
    expect(res.rows[0]).toMatchObject({ customerNumber: expect.stringMatching(/^K-\d{5}$/), estimatedVolume: 'V200_500', city: 'Offenburg' });
    expect(res.rows[0].lastContactAt?.toISOString()).toBe('2026-11-03T00:00:00.000Z');
    // ungültige Filterwerte werden ignoriert (kein SQL-/Enum-Fehler)
    const res2 = await listCustomers(customerParams({ status: "'; DROP TABLE x;--", sort: 'passwordHash', dir: 'asc' }));
    expect(res2.rows.length).toBeGreaterThanOrEqual(0);
  });
});
