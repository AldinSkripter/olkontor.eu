import { randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { db } from '@/lib/db';
import { epcPayload, bankAccount, invoiceFormSchema } from '@/lib/services/invoice-logic';
import { issueInvoice, sendInvoice } from '@/lib/services/invoices';
import { submitContact } from '@/lib/services/inquiries';
import { todayKey } from '@/lib/services/pickups-logic';
import { startSmtp } from '../e2e/smtp-mock';

const fixtures = vi.hoisted(() => ({
  port: 58459,
  holder: 'Öl-Kontor Test',
  iban: 'DE89370400440532013000',
  disabledSmtp: false,
}));

vi.mock('@/lib/settings', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/settings')>();
  return {
    ...actual,
    getCompany: async () => ({
      name: 'Öl-Kontor Test', ownerName: 'Öl-Kontor Test', street: 'Musterstraße 1',
      postalCode: '77855', city: 'Achern', country: 'Deutschland', vatId: 'DE123456789',
      phone: '+49 160 8140656', phoneHref: 'tel:+491608140656', email: 'test@example.com', smallBusiness: false, siteUrl: 'https://example.com',
    }),
    getSettings: async () => ({
      'billing.holder': fixtures.holder, 'billing.iban': fixtures.iban,
      'smtp.host': fixtures.disabledSmtp ? '' : '127.0.0.1', 'smtp.fromAddress': 'test@example.com',
      'smtp.port': fixtures.port, 'smtp.security': 'none',
    }),
  };
});

const invoiceIds: string[] = [];
const listingIds: string[] = [];
const email = `trade-invoice-${randomUUID()}@example.com`;
afterAll(async () => {
  await db.emailLog.deleteMany({ where: { relatedType: 'invoice', relatedId: { in: invoiceIds } } });
  await db.invoice.deleteMany({ where: { id: { in: invoiceIds } } });
  await db.contactMessage.deleteMany({ where: { email } });
  await db.tradeListing.deleteMany({ where: { id: { in: listingIds } } });
});

describe('Rechnungen und Fahrzeughandel', () => {
  it('stellt eine Rechnung einmal aus, speichert das PDF und kann nach SMTP-Fehler an eine andere Adresse senden', async () => {
    const id = randomUUID();
    invoiceIds.push(id);
    const input = invoiceFormSchema.parse({
      id, recipientName: 'Sabina Čović', street: 'Hauptstraße 15', postalCode: '77855', city: 'Achern', country: 'Deutschland',
      recipientEmail: email, deliveredOn: todayKey(), dueOn: '', taxMode: 'standard', paid: false, sendNow: true,
      positions: [{ description: 'Gebrauchter Traktor, FIN 1234', quantity: '2', unitCents: '1500,50' }],
    });
    const results = await Promise.all([issueInvoice(input), issueInvoice(input)]);
    expect(results.map((result) => result.created).sort()).toEqual([false, true]);
    const invoice = await db.invoice.findUniqueOrThrow({ where: { id } });
    expect(invoice.totalCents).toBe(357119);
    expect(invoice.recipientEmail).toBe(email);
    const nextId = randomUUID();
    invoiceIds.push(nextId);
    await issueInvoice({ ...input, id: nextId, paid: true, sendNow: false });
    const next = await db.invoice.findUniqueOrThrow({ where: { id: nextId } });
    expect(next.number.split('-').slice(0, 2)).toEqual(invoice.number.split('-').slice(0, 2));
    expect(Number(next.number.split('-').at(-1))).toBe(Number(invoice.number.split('-').at(-1)) + 1);
    const bank = bankAccount(fixtures.holder, fixtures.iban, '')!;
    expect(epcPayload(bank, invoice.totalCents, invoice.number).split('\n')).toEqual([
      'BCD', '002', '1', 'SCT', '', fixtures.holder, fixtures.iban, 'EUR3571.19', '', '', invoice.number,
    ]);
    const mupdf = await import('mupdf');
    const pdf = mupdf.Document.openDocument(invoice.pdf, 'application/pdf');
    expect(pdf.countPages()).toBe(1);
    const page = pdf.loadPage(0);
    const text = page.toStructuredText('preserve-whitespace').asText();
    expect(text).toContain('Sabina Čović');
    expect(text).toContain('Umsatzsteuer (19 %)');
    expect(text).toContain('SEPA-ÜBERWEISUNG');
    expect(text).toContain(fixtures.iban.match(/.{1,4}/g)!.join(' '));
    if (process.env.INVOICE_TEST_PREVIEW === '1') {
      mkdirSync('.shots', { recursive: true });
      writeFileSync('.shots/test-invoice.png', page.toPixmap(mupdf.Matrix.scale(2, 2), mupdf.ColorSpace.DeviceRGB, false).asPNG());
    }

    fixtures.disabledSmtp = true;
    try {
      expect((await sendInvoice(id, email)).ok).toBe(false);
    } finally {
      fixtures.disabledSmtp = false;
    }
    const smtp = await startSmtp(fixtures.port);
    try {
      const delivery = await sendInvoice(id, 'rechnung@example.com');
      expect(delivery.ok).toBe(true);
      expect(smtp.messages).toHaveLength(1);
      expect(smtp.messages[0]).toContain('rechnung@example.com');
      expect(smtp.messages[0]).toContain('Guten Tag Sabina');
      expect(smtp.messages[0]).toContain('Rechnungsbetrag');
      expect(smtp.messages[0]).toContain(`Rechnung-${invoice.number}.pdf`);
      const base64 = Buffer.from(invoice.pdf).toString('base64');
      expect(smtp.messages[0].replaceAll('\n', '')).toContain(base64);
    } finally {
      smtp.close();
    }
  });

  it('übernimmt Inserat und Handelsrichtung in das Nachrichten-Postfach', async () => {
    const listing = await db.tradeListing.create({
      data: { title: 'Traktor Test', category: 'agrarfahrzeuge', description: 'Testangebot', published: true },
    });
    listingIds.push(listing.id);
    const input = { name: 'Sabina Čović', email, phone: undefined, subject: undefined, message: 'Haben Sie dieses Fahrzeug noch?', privacyAccepted: true as const };
    const context = { ip: '127.0.0.1', ownHost: 'localhost' };
    const sale = await submitContact({ ...input, trade: { direction: 'buy', category: 'pkw', listingId: listing.id } }, context);
    const purchase = await submitContact({ ...input, trade: { direction: 'sell', category: 'pkw' } }, context);
    expect(sale.id).not.toBe(purchase.id);
    await expect(db.contactMessage.findUniqueOrThrow({ where: { id: sale.id } })).resolves.toMatchObject({
      subject: 'Fahrzeughandel · Verkauf · Agrarfahrzeuge & Traktoren',
      message: expect.stringContaining(listing.title),
    });
    await expect(db.contactMessage.findUniqueOrThrow({ where: { id: purchase.id } })).resolves.toMatchObject({
      subject: 'Fahrzeughandel · Ankauf · Pkw',
    });
  });
});
