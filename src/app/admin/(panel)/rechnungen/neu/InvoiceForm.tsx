'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { AInput, AdminForm, ASelect, SubmitButton, useFormState } from '@/components/admin/AdminForm';
import { Badge, Card } from '@/components/admin/ui';
import { centsField, invoiceQuantity, invoiceTotals, MAX_INVOICE_CENTS, TAX_MODES, type InvoiceInput } from '@/lib/services/invoice-logic';
import { euro } from '@/lib/trade';
import { issueInvoiceAction } from '../actions';

type Line = { id: number; quantity: string; price: string };
type TaxMode = InvoiceInput['taxMode'];

function parseLine(line: Line) {
  const quantity = invoiceQuantity.safeParse(line.quantity);
  const unitCents = centsField.safeParse(line.price);
  return quantity.success && unitCents.success ? { quantity: quantity.data, unitCents: unitCents.data } : null;
}

function Positions({ lines, add, remove, update, netPrices }: {
  lines: Line[];
  add: () => void;
  remove: (id: number) => void;
  update: (id: number, field: 'quantity' | 'price', value: string) => void;
  netPrices: boolean;
}) {
  const { fieldErrors } = useFormState();
  return (
    <Card title="Rechnungspositionen">
      <fieldset aria-label="Rechnungspositionen" className="space-y-3">
        {lines.map((line, index) => {
          const values = parseLine(line);
          const errors = ['description', 'quantity', 'unitCents'].map((field) => fieldErrors?.[`positions.${index}.${field}`]).filter(Boolean);
          return (
            <div key={line.id} className="rounded-sm border border-ink-200 p-3 sm:p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <p className="text-sm font-bold">Position {index + 1}</p>
                {lines.length > 1 && <button type="button" className="text-xs font-semibold underline" aria-label={`Position ${index + 1} entfernen`}
                  onClick={() => remove(line.id)}>Entfernen</button>}
              </div>
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_5rem_9rem]">
                <AInput name="description[]" label="Bezeichnung" required maxLength={350} placeholder="z. B. Fahrzeug, Modell, FIN" />
                <AInput name="quantity[]" label="Menge" required inputMode="numeric" value={line.quantity} onChange={(e) => update(line.id, 'quantity', e.target.value)} />
                <AInput name="price[]" label={netPrices ? 'Einzelpreis netto €' : 'Einzelpreis €'} required inputMode="decimal" value={line.price} onChange={(e) => update(line.id, 'price', e.target.value)} />
              </div>
              {errors.map((error, i) => <p role="alert" key={i} className="mt-1 text-xs font-bold text-danger-600">{error}</p>)}
              <p className="mt-3 text-right text-xs text-ink-600">
                Positionsbetrag <strong className="ml-1 num-tabular text-sm text-ink-950">{values ? euro(values.quantity * values.unitCents) : '–'}</strong>
              </p>
            </div>
          );
        })}
        <button type="button" className="btn btn-outline btn-sm" disabled={lines.length >= 50} onClick={add}>Position hinzufügen</button>
      </fieldset>
    </Card>
  );
}

export function InvoiceForm({ id, today, defaultDueOn, smallBusiness, smtpConfigured, bankReady }: {
  id: string;
  today: string;
  defaultDueOn: string;
  smallBusiness: boolean;
  smtpConfigured: boolean;
  bankReady: boolean;
}) {
  const [lines, setLines] = useState<Line[]>([{ id: 0, quantity: '1', price: '' }]);
  const nextId = useRef(1);
  const [taxMode, setTaxMode] = useState<TaxMode>(smallBusiness ? 'small' : 'standard');
  const [paid, setPaid] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState('');
  const [autoSend, setAutoSend] = useState(smtpConfigured);
  const [dueOn, setDueOn] = useState(defaultDueOn);
  const options = Object.entries(TAX_MODES).filter(([value]) => smallBusiness ? value === 'small' : value !== 'small');
  const parsed = lines.flatMap((line) => parseLine(line) ?? []);
  const totals = invoiceTotals(parsed, taxMode);
  const complete = parsed.length === lines.length;
  const overLimit = totals.total > MAX_INVOICE_CENTS;
  const sendNow = smtpConfigured && !!recipientEmail.trim() && autoSend;

  function addLine() {
    const id = nextId.current++;
    setLines((list) => [...list, { id, quantity: '1', price: '' }]);
  }

  return (
    <AdminForm action={issueInvoiceAction} className="space-y-5">
      <input type="hidden" name="id" value={id} />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(17rem,0.58fr)]">
        <div className="min-w-0 space-y-5">
          <Card title="Rechnungsempfänger">
            <fieldset aria-label="Rechnungsempfänger" className="grid gap-4 sm:grid-cols-2">
              <AInput name="recipientName" label="Vollständiger Name oder Firma" required maxLength={160} />
              <AInput name="recipientEmail" label="E-Mail-Adresse (optional)" type="email" value={recipientEmail} onChange={(e) => setRecipientEmail(e.target.value)} />
              <AInput name="street" label="Straße und Hausnummer" required maxLength={120} />
              <AInput name="postalCode" label="Postleitzahl" required maxLength={15} />
              <AInput name="city" label="Ort" required maxLength={100} />
              <AInput name="country" label="Land" required defaultValue="Deutschland" maxLength={80} />
            </fieldset>
          </Card>
          <Card title="Rechnungsdaten">
            <fieldset aria-label="Rechnungsdaten" className="grid gap-4 sm:grid-cols-2">
              <AInput name="deliveredOn" label="Liefer- / Leistungsdatum" type="date" defaultValue={today} required />
              <ASelect name="taxMode" label="Besteuerung" required value={taxMode} onChange={(e) => setTaxMode(e.target.value as TaxMode)}
                options={options.map(([value, label]) => ({ value, label }))} />
              {paid ? <input type="hidden" name="dueOn" value="" /> : (
                <AInput name="dueOn" label="Fälligkeitsdatum" type="date" min={today} value={dueOn} onChange={(e) => setDueOn(e.target.value)} hint="Standard: 14 Tage ab Ausstellung." />
              )}
              <label className="flex items-start gap-2 self-center text-sm font-semibold">
                <input type="checkbox" name="paid" checked={paid} onChange={(e) => setPaid(e.target.checked)} className="mt-0.5 size-4 accent-ink-950" />
                Bereits bezahlt
              </label>
            </fieldset>
          </Card>
          <Positions lines={lines} add={addLine} netPrices={totals.rate > 0}
            remove={(id) => setLines((list) => list.filter((line) => line.id !== id))}
            update={(id, field, value) => setLines((list) => list.map((line) => line.id === id ? { ...line, [field]: value } : line))} />
        </div>

        <aside aria-label="Rechnungsübersicht" className="overflow-hidden rounded-sm border border-ink-200 bg-white lg:sticky lg:top-8">
          <div className="border-t-4 border-gold-500 bg-ivory-100 px-5 py-5">
            <p className="font-display text-lg font-bold">Rechnungsübersicht</p>
            <p className="mt-1 text-sm text-ink-600">{lines.length} {lines.length === 1 ? 'Position' : 'Positionen'}</p>
          </div>
          <div className="space-y-5 p-5">
            <dl className="space-y-3 text-sm num-tabular">
              {!!totals.rate && <>
                <div className="flex justify-between gap-3"><dt>Nettobetrag</dt><dd>{complete ? euro(totals.net) : '–'}</dd></div>
                <div className="flex justify-between gap-3"><dt>Umsatzsteuer ({totals.rate} %)</dt><dd>{complete ? euro(totals.tax) : '–'}</dd></div>
              </>}
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-ink-200 pt-3">
                <dt className="font-bold">Rechnungsbetrag</dt>
                <dd className="text-2xl font-bold" aria-live="polite">{complete ? euro(totals.total) : '–'}</dd>
              </div>
            </dl>
            {overLimit && <p role="alert" className="text-xs font-semibold text-danger-600">Der Höchstbetrag beträgt {euro(MAX_INVOICE_CENTS)}.</p>}
            <div className="space-y-2 border-t border-ink-200 pt-4">
              <Badge tone={paid || bankReady ? 'gold' : 'red'}>{paid ? 'Bereits bezahlt' : bankReady ? 'SEPA-GiroCode im PDF' : 'Bankdaten fehlen'}</Badge>
              {!paid && !bankReady && <p className="text-xs"><Link href="/admin/einstellungen?gruppe=billing" className="font-bold underline">Bankdaten für die Überweisung hinterlegen</Link></p>}
            </div>
            <div className="space-y-2 border-t border-ink-200 pt-4">
              <p className="text-sm font-bold">Versand</p>
              {smtpConfigured ? (
                <>
                  <label className="flex items-start gap-2 text-sm">
                    <input type="checkbox" name="sendNow" checked={sendNow} disabled={!recipientEmail.trim()}
                      onChange={(e) => setAutoSend(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-ink-950" />
                    PDF direkt per E-Mail senden
                  </label>
                  {!recipientEmail.trim() && <p className="text-xs text-ink-600">Für den Direktversand eine Empfängeradresse eingeben.</p>}
                </>
              ) : (
                <p className="text-xs leading-relaxed text-ink-600">PDF nach dem Ausstellen herunterladen und über Ihr E-Mail-Postfach versenden.</p>
              )}
            </div>
            <SubmitButton className="btn btn-primary w-full" pendingLabel="Rechnung wird ausgestellt …">{sendNow ? 'Rechnung ausstellen und senden' : 'Rechnung ausstellen'}</SubmitButton>
            <p className="text-xs text-ink-600">Die Rechnungsnummer wird beim Ausstellen vergeben.</p>
          </div>
        </aside>
      </div>
    </AdminForm>
  );
}
