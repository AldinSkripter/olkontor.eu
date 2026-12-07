'use client';

import { useState } from 'react';
import { ACheckbox, AInput, AdminForm, ASelect, SubmitButton, useFormState } from '@/components/admin/AdminForm';
import { TAX_MODES } from '@/lib/services/invoice-logic';
import { issueInvoiceAction } from '../actions';

function Positions() {
  const [ids, setIds] = useState([0]);
  const [nextId, setNextId] = useState(1);
  const { fieldErrors } = useFormState();
  return (
    <fieldset className="space-y-3">
      <legend className="mb-3 text-lg font-bold">Rechnungspositionen</legend>
      {ids.map((id, index) => {
        const errors = ['description', 'quantity', 'unitCents'].map((field) => fieldErrors?.[`positions.${index}.${field}`]).filter(Boolean);
        return (
          <div key={id} className="rounded-sm border border-ink-200 p-3">
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="text-sm font-bold">Position {index + 1}</p>
              {ids.length > 1 && <button type="button" className="text-sm font-semibold underline" aria-label={`Position ${index + 1} entfernen`}
                onClick={() => setIds((items) => items.filter((item) => item !== id))}>Entfernen</button>}
            </div>
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_6rem_9rem]">
              <AInput name="description[]" label="Bezeichnung" required maxLength={350} placeholder="z. B. Fahrzeug, Modell, FIN" />
              <AInput name="quantity[]" label="Menge" required inputMode="numeric" defaultValue="1" />
              <AInput name="price[]" label="Einzelpreis €" required inputMode="decimal" />
            </div>
            {errors.map((error, i) => <p role="alert" key={i} className="mt-1 text-xs font-bold text-danger-600">{error}</p>)}
          </div>
        );
      })}
      <button type="button" className="btn btn-outline btn-sm" disabled={ids.length >= 50} onClick={() => {
        setIds((items) => [...items, nextId]);
        setNextId((id) => id + 1);
      }}>Position hinzufügen</button>
    </fieldset>
  );
}

export function InvoiceForm({ id, today, smallBusiness }: { id: string; today: string; smallBusiness: boolean }) {
  const options = Object.entries(TAX_MODES).filter(([value]) => smallBusiness ? value === 'small' : value !== 'small');
  return (
    <AdminForm action={issueInvoiceAction}>
      <input type="hidden" name="id" value={id} />
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 text-lg font-bold">Rechnungsempfänger</legend>
        <AInput name="recipientName" label="Vollständiger Name oder Firma" required maxLength={160} />
        <AInput name="recipientEmail" label="E-Mail-Adresse" type="email" />
        <AInput name="street" label="Straße und Hausnummer" required maxLength={120} />
        <AInput name="postalCode" label="Postleitzahl" required maxLength={15} />
        <AInput name="city" label="Ort" required maxLength={100} />
        <AInput name="country" label="Land" required defaultValue="Deutschland" maxLength={80} />
      </fieldset>
      <fieldset className="grid gap-4 sm:grid-cols-3">
        <legend className="mb-3 text-lg font-bold">Rechnungsdaten</legend>
        <AInput name="deliveredOn" label="Liefer- / Leistungsdatum" type="date" defaultValue={today} required />
        <AInput name="dueOn" label="Fälligkeitsdatum" type="date" min={today} hint="Standard: 14 Tage ab Ausstellung." />
        <div>
          <ASelect name="taxMode" label="Besteuerung" required defaultValue={smallBusiness ? 'small' : 'standard'} options={options.map(([value, label]) => ({ value, label }))} />
          <p className="mt-1 text-xs text-ink-600">Bei 19 % oder 7 % bitte Netto-Einzelpreise eingeben. Bei § 19 oder § 25a bitte Endpreise eingeben.</p>
        </div>
      </fieldset>
      <Positions />
      <ACheckbox name="paid" label="Rechnung wurde bereits bezahlt" hint="Das PDF enthält in diesem Fall einen Zahlungsvermerk." />
      <ACheckbox name="sendNow" label="PDF nach dem Ausstellen an die eingegebene E-Mail-Adresse senden" defaultChecked />
      <SubmitButton pendingLabel="Rechnung wird ausgestellt …">Rechnung ausstellen</SubmitButton>
    </AdminForm>
  );
}
