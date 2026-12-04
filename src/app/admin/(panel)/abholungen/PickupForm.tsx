'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AdminForm, AInput, ASelect, ATextarea, SubmitButton, useFormState } from '@/components/admin/AdminForm';
import { CustomerPicker, type CustomerOption } from '@/components/admin/calendar/CustomerPicker';
import { PICKUP_STATUS_LABEL, enumOptions } from '@/lib/labels';
import { calcTotal, formatEuro } from '@/lib/services/pickups-logic';
import { savePickupAction } from './actions';

export type PickupFormValues = {
  id?: string;
  customerId?: string;
  street?: string;
  postalCode?: string;
  city?: string;
  scheduledAt?: string;
  estimatedLiters?: number | null;
  actualLiters?: number | null;
  containerCount?: number | null;
  pricePerLiter?: number | null;
  totalAmount?: number | null;
  notes?: string | null;
  status?: string;
};

const numStr = (n: number | null | undefined) => (n === null || n === undefined ? '' : String(n).replace('.', ','));
const parse = (s: string) => {
  const n = Number(s.replace(',', '.'));
  return s.trim() && Number.isFinite(n) ? n : undefined;
};

export function PickupForm({ customers, values, cancelHref }: { customers: CustomerOption[]; values: PickupFormValues; cancelHref: string }) {
  const [addr, setAddr] = useState({ street: values.street ?? '', postalCode: values.postalCode ?? '', city: values.city ?? '', rev: 0 });
  const [actual, setActual] = useState(values.actualLiters ?? undefined);
  const [price, setPrice] = useState(values.pricePerLiter ?? undefined);
  const [total, setTotal] = useState(numStr(values.totalAmount));
  const [totalRev, setTotalRev] = useState(0);
  const [touched, setTouched] = useState(values.totalAmount !== null && values.totalAmount !== undefined);

  // Vorschlag nur aus der tatsächlichen Menge – eine Schätzung soll keine „Gesamtsumme“ festschreiben
  const suggestion = calcTotal(actual, price);
  const suggestionStr = suggestion === undefined ? '' : numStr(suggestion);

  function adopt(s: string) {
    setTotal(s);
    setTotalRev((r) => r + 1);
  }

  return (
    <AdminForm action={savePickupAction} className="space-y-5">
      {values.id && <input type="hidden" name="id" value={values.id} />}
      <CustomerPickerWithState
        customers={customers}
        defaultValue={values.customerId}
        onPick={(o) => o && setAddr((a) => ({ street: o.street, postalCode: o.postalCode, city: o.city, rev: a.rev + 1 }))}
      />

      <fieldset className="space-y-4">
        <legend className="a-label">Abholadresse</legend>
        <AInput key={`s${addr.rev}`} name="street" label="Straße und Hausnummer" defaultValue={addr.street} maxLength={120} autoComplete="off" />
        <div className="grid grid-cols-[8rem_1fr] gap-4">
          <AInput key={`p${addr.rev}`} name="postalCode" label="PLZ" defaultValue={addr.postalCode} inputMode="numeric" maxLength={5} />
          <AInput key={`c${addr.rev}`} name="city" label="Ort" defaultValue={addr.city} maxLength={80} />
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <AInput name="scheduledAt" label="Geplanter Termin" type="datetime-local" required defaultValue={values.scheduledAt} hint="Zeiten in deutscher Zeit (MEZ/MESZ)." />
        <ASelect
          name="status"
          label="Status"
          required
          defaultValue={values.status ?? 'GEPLANT'}
          options={enumOptions(PICKUP_STATUS_LABEL)}
          hint="„Verschoben“: bitte den neuen Termin eintragen."
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <AInput name="estimatedLiters" label="Geschätzte Menge (l)" inputMode="numeric" defaultValue={values.estimatedLiters ?? ''} />
        <AInput name="actualLiters" label="Tatsächliche Menge (l)" inputMode="decimal" defaultValue={numStr(values.actualLiters)} onChange={(e) => {
          const v = parse(e.target.value);
          setActual(v);
          if (!touched) adopt(numStr(calcTotal(v, price)));
        }} hint="Pflicht beim Abschluss." />
        <AInput name="containerCount" label="Anzahl Behälter" inputMode="numeric" defaultValue={values.containerCount ?? ''} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <AInput
          name="pricePerLiter"
          label="Vereinbarter Ankaufspreis (€ je Liter, optional)"
          inputMode="decimal"
          defaultValue={numStr(values.pricePerLiter)}
          onChange={(e) => {
            const v = parse(e.target.value);
            setPrice(v);
            if (!touched) adopt(numStr(calcTotal(actual, v)));
          }}
        />
        <div>
          <AInput
            key={`t${totalRev}`}
            name="totalAmount"
            label="Gesamtsumme (€, optional)"
            inputMode="decimal"
            defaultValue={total}
            onChange={(e) => {
              setTotal(e.target.value);
              setTouched(e.target.value.trim() !== '');
            }}
          />
          {suggestionStr && suggestionStr !== total && (
            <p className="mt-1 text-xs text-ink-600">
              Vorschlag Menge × Preis: <strong>{formatEuro(suggestion)}</strong>{' '}
              <button type="button" className="font-bold underline decoration-gold-500 decoration-2 underline-offset-2" onClick={() => { adopt(suggestionStr); setTouched(false); }}>
                übernehmen
              </button>
            </p>
          )}
        </div>
      </div>

      <ATextarea name="notes" label="Notizen" defaultValue={values.notes} rows={4} hint="Intern, z. B. Zugang, Ansprechpartner vor Ort." />

      <div className="flex flex-wrap items-center gap-3 border-t border-ink-100 pt-5">
        <SubmitButton>{values.id ? 'Änderungen speichern' : 'Abholung anlegen'}</SubmitButton>
        <Link href={cancelHref} className="btn btn-outline btn-sm">
          Abbrechen
        </Link>
      </div>
    </AdminForm>
  );
}

function CustomerPickerWithState({ customers, defaultValue, onPick }: { customers: CustomerOption[]; defaultValue?: string; onPick: (o: CustomerOption | null) => void }) {
  const st = useFormState();
  return <CustomerPicker options={customers} defaultValue={defaultValue} error={st.fieldErrors?.customerId} onChange={onPick} />;
}
