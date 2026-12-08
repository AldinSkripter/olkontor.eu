import 'server-only';
import { db } from '@/lib/db';
import { UserError } from '@/lib/admin/action';
import { sendEmail } from '@/lib/email/send';
import { renderInvoicePdf } from '@/lib/pdf/invoice';
import { getCompany, getSettings } from '@/lib/settings';
import { euro } from '@/lib/trade';
import { addDays, todayKey } from './pickups-logic';
import { bankAccount, invoiceTotals, MAX_INVOICE_CENTS, type InvoiceInput } from './invoice-logic';

export const invoiceFileName = (number: string) => `Rechnung-${number}.pdf`;

export async function getInvoiceSetup() {
  const [company, settings] = await Promise.all([getCompany(), getSettings()]);
  const bank = bankAccount(String(settings['billing.holder'] ?? ''), String(settings['billing.iban'] ?? ''), String(settings['billing.bic'] ?? ''));
  const missing: string[] = [];
  if (!company.name || !company.ownerName || !company.street || !company.postalCode || !company.city || !company.country) {
    missing.push('Vollständiger Firmenname, Inhaber / Vertretung und Anschrift unter Einstellungen.');
  }
  if (!company.vatId && !company.taxNumber) missing.push('Steuernummer oder USt-IdNr. unter Rechtliche Angaben.');
  return { company, bank, missing };
}

export async function issueInvoice(form: InvoiceInput) {
  const existing = await db.invoice.findUnique({ where: { id: form.id }, select: { id: true } });
  if (existing) return { id: existing.id, created: false };

  const { company, bank, missing } = await getInvoiceSetup();
  if (missing.length) throw new UserError(missing.join(' '));
  if (!form.paid && !bank) throw new UserError('Für eine offene Rechnung bitte gültige Bankdaten unter Einstellungen → Rechnungen hinterlegen.');
  if (company.smallBusiness !== (form.taxMode === 'small')) {
    throw new UserError('Die gewählte Besteuerung stimmt nicht mit dem Kleinunternehmer-Status in den Einstellungen überein.', { taxMode: 'Bitte prüfen.' });
  }

  const issuedOn = todayKey();
  const dueOn = form.paid ? null : form.dueOn || addDays(issuedOn, 14);
  if (dueOn && dueOn < issuedOn) throw new UserError('Die Fälligkeit darf nicht vor dem Rechnungsdatum liegen.', { dueOn: 'Bitte ein späteres Datum wählen.' });
  const { total } = invoiceTotals(form.positions, form.taxMode);
  if (total < 1 || total > MAX_INVOICE_CENTS) throw new UserError(`Der Rechnungsbetrag muss zwischen 0,01 € und ${euro(MAX_INVOICE_CENTS)} liegen.`);
  const year = issuedOn.slice(0, 4);
  const key = `invoice:${year}`;

  return db.$transaction(async (tx) => {
    // Serialize retries of the same form before advancing the yearly counter.
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`invoice-form:${form.id}`}, 0))::text`;
    const concurrent = await tx.invoice.findUnique({ where: { id: form.id }, select: { id: true } });
    if (concurrent) return { id: concurrent.id, created: false };

    const counter = await tx.counter.upsert({ where: { key }, create: { key, value: 1 }, update: { value: { increment: 1 } } });
    const number = `RE-${year}-${String(counter.value).padStart(4, '0')}`;
    const pdf = await renderInvoicePdf({ form, company, bank: form.paid ? null : bank, number, issuedOn, dueOn });
    const invoice = await tx.invoice.create({
      data: { id: form.id, number, recipientName: form.recipientName, recipientEmail: form.recipientEmail, issuedOn, dueOn, totalCents: total, pdf: new Uint8Array(pdf) },
      select: { id: true, number: true },
    });
    return { ...invoice, created: true };
  }, { timeout: 15_000 });
}

export async function sendInvoice(id: string, to: string) {
  const invoice = await db.invoice.findUnique({ where: { id }, select: { id: true, number: true, recipientName: true, totalCents: true, dueOn: true } });
  if (!invoice) throw new UserError('Rechnung nicht gefunden.');
  return sendEmail({
    template: 'invoice_sent',
    to,
    vars: { name: invoice.recipientName, rechnungsnummer: invoice.number },
    summary: [
      ['Rechnungsnummer', invoice.number],
      ['Rechnungsbetrag', euro(invoice.totalCents)],
      invoice.dueOn ? ['Fällig am', invoice.dueOn.split('-').reverse().join('.')] : ['Zahlungsstatus', 'Bereits bezahlt'],
    ],
    attachments: [{ kind: 'invoice-pdf', invoiceId: id, filename: invoiceFileName(invoice.number) }],
    related: { type: 'invoice', id },
  });
}
