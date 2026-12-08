import { z } from 'zod';
import { parseDayKey } from './pickups-logic';
import { optionalEmail, trimmed } from '@/lib/validation/common';

export const TAX_MODES = {
  standard: '19 % Umsatzsteuer',
  reduced: '7 % Umsatzsteuer',
  margin: 'Differenzbesteuerung (§ 25a UStG)',
  small: 'Kleinunternehmer (§ 19 UStG)',
} as const;

const MAX_EPC_CENTS = 99_999_999_999;
export const MAX_INVOICE_CENTS = 2_147_483_647;
export const centsField = z.string().trim().regex(/^\d{1,9}(?:[.,]\d{1,2})?$/, 'Bitte einen Betrag mit höchstens zwei Nachkommastellen eingeben.')
  .transform((value) => {
    const [whole, fraction = ''] = value.split(/[.,]/);
    return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  });

const dateField = z.string().refine((value) => parseDayKey(value) !== null, 'Bitte ein gültiges Datum eingeben.');
export const invoiceQuantity = z.string().regex(/^[1-9]\d{0,3}$/, 'Bitte eine Stückzahl zwischen 1 und 9999 eingeben.').transform(Number);
const position = z.object({
  description: trimmed('Bezeichnung', 350),
  quantity: invoiceQuantity,
  unitCents: centsField,
});

export const invoiceFormSchema = z.object({
  id: z.uuid(),
  recipientName: trimmed('Name / Firma', 160),
  street: trimmed('Straße und Hausnummer', 120),
  postalCode: trimmed('Postleitzahl', 15),
  city: trimmed('Ort', 100),
  country: trimmed('Land', 80),
  recipientEmail: optionalEmail,
  deliveredOn: dateField,
  dueOn: z.union([z.literal(''), dateField]),
  taxMode: z.enum(['standard', 'reduced', 'margin', 'small']),
  paid: z.boolean(),
  sendNow: z.boolean(),
  positions: z.array(position).min(1).max(50),
}).superRefine((form, ctx) => {
  if (form.sendNow && !form.recipientEmail) ctx.addIssue({ code: 'custom', path: ['recipientEmail'], message: 'Für den Versand ist eine E-Mail-Adresse erforderlich.' });
});

export type InvoiceInput = z.output<typeof invoiceFormSchema>;

export function invoiceTotals(positions: Pick<InvoiceInput['positions'][number], 'quantity' | 'unitCents'>[], taxMode: InvoiceInput['taxMode']) {
  const net = positions.reduce((sum, item) => sum + item.quantity * item.unitCents, 0);
  const rate = taxMode === 'standard' ? 19 : taxMode === 'reduced' ? 7 : 0;
  const tax = Math.floor((net * rate + 50) / 100);
  return { net, rate, tax, total: net + tax };
}

const EEA = new Set('AT BE BG HR CY CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE'.split(' '));

export function normalizeIban(value: string) {
  const iban = value.replace(/\s/g, '').toUpperCase();
  if (!/^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$/.test(iban) || (iban.startsWith('DE') && !/^DE\d{20}$/.test(iban))) return null;
  if (Number(iban.slice(2, 4)) < 2 || Number(iban.slice(2, 4)) > 98) return null;
  const digits = (iban.slice(4) + iban.slice(0, 4)).replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  return BigInt(digits) % 97n === 1n ? iban : null;
}

export const validBic = (bic: string) => /^[A-Z]{6}[A-Z0-9]{2}(?:[A-Z0-9]{3})?$/.test(bic);

export function bankAccount(holder: string, ibanValue: string, bicValue: string) {
  holder = holder.trim();
  const iban = normalizeIban(ibanValue);
  const bic = bicValue.trim().toUpperCase();
  if (!iban || !holder || holder.length > 70 || /[\u0000-\u001f\u007f]/u.test(holder)) return null;
  if (bic ? !validBic(bic) : !EEA.has(iban.slice(0, 2))) return null;
  return { holder, iban, bic };
}

export type BankAccount = NonNullable<ReturnType<typeof bankAccount>>;

export function epcPayload(bank: BankAccount, cents: number, reference: string) {
  if (!Number.isSafeInteger(cents) || cents < 1 || cents > MAX_EPC_CENTS || !/^[A-Za-z0-9-]{1,140}$/.test(reference)) {
    throw new Error('Ungültiger Betrag oder Verwendungszweck für den GiroCode.');
  }
  return ['BCD', '002', '1', 'SCT', bank.bic, bank.holder, bank.iban, `EUR${(cents / 100).toFixed(2)}`, '', '', reference].join('\n');
}
