import { AInput, ASelect, ATextarea, AdminForm, SubmitButton } from '@/components/admin/AdminForm';
import { toInputDate } from '@/components/admin/crm/format';
import {
  BUSINESS_TYPE_LABEL,
  CONTAINER_LABEL,
  CUSTOMER_STATUS_LABEL,
  MONTHLY_VOLUME_LABEL,
  PICKUP_PREFERENCE_LABEL,
  SOURCE_LABEL,
  enumOptions,
} from '@/lib/labels';
import type { Customer } from '@/generated/prisma/client';
import type { ActionState } from '@/lib/admin/form';

const CHANNELS = [
  { value: 'TELEFON', label: 'Telefon' },
  { value: 'EMAIL', label: 'E-Mail' },
  { value: 'PERSOENLICH', label: 'Persönlich / vor Ort' },
];

/** Formular für Kundenstammdaten (Neuanlage und Bearbeitung). Server-Komponente, die die Client-Felder zusammensetzt. */
export function CustomerForm({
  action,
  customer,
  submitLabel,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  customer?: Customer;
  submitLabel: string;
}) {
  const c = customer;
  return (
    <AdminForm action={action} className="space-y-8">
      {c && <input type="hidden" name="id" value={c.id} />}

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 font-display text-base font-bold">Betrieb</legend>
        <AInput name="companyName" label="Firmenname" required defaultValue={c?.companyName} maxLength={120} className="sm:col-span-2" />
        <ASelect name="businessType" label="Betriebsart" required defaultValue={c?.businessType ?? 'RESTAURANT'} options={enumOptions(BUSINESS_TYPE_LABEL)} />
        <AInput name="contactPerson" label="Ansprechpartner" defaultValue={c?.contactPerson} maxLength={100} />
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 font-display text-base font-bold">Kontakt und Adresse</legend>
        <AInput name="phone" label="Telefonnummer" type="tel" defaultValue={c?.phone} maxLength={30} />
        <AInput name="email" label="E-Mail-Adresse" type="email" defaultValue={c?.email} maxLength={254} />
        <AInput name="street" label="Straße und Hausnummer" defaultValue={c?.street} maxLength={120} className="sm:col-span-2" />
        <AInput name="postalCode" label="Postleitzahl" inputMode="numeric" defaultValue={c?.postalCode} maxLength={5} />
        <AInput name="city" label="Ort" defaultValue={c?.city} maxLength={80} />
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 font-display text-base font-bold">Altspeiseöl und Abholung</legend>
        <AInput name="estimatedLiters" label="Geschätzte Monatsmenge (Liter)" inputMode="numeric" defaultValue={c?.estimatedLiters} hint="Leer = Schätzung aus der Auswahlstufe rechts." />
        <ASelect name="estimatedVolume" label="Mengenstufe (aus Anfrage)" defaultValue={c?.estimatedVolume ?? 'UNBEKANNT'} options={enumOptions(MONTHLY_VOLUME_LABEL)} />
        <ASelect name="hasContainer" label="Sammelbehälter vorhanden" defaultValue={c?.hasContainer ?? 'UNSICHER'} options={enumOptions(CONTAINER_LABEL)} />
        <AInput name="containerCount" label="Anzahl der Sammelbehälter" inputMode="numeric" defaultValue={c?.containerCount} />
        <ASelect name="pickupFrequency" label="Gewünschte Abholfrequenz" defaultValue={c?.pickupFrequency ?? 'NACH_VEREINBARUNG'} options={enumOptions(PICKUP_PREFERENCE_LABEL)} />
        <ATextarea name="agreedTerms" label="Vereinbarte Ankaufskonditionen" defaultValue={c?.agreedTerms} rows={3} className="sm:col-span-2" hint="Nur tatsächlich vereinbarte Konditionen eintragen." />
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 font-display text-base font-bold">Vertrieb</legend>
        <ASelect name="status" label="Kundenstatus / Interesse" defaultValue={c?.status ?? 'NEU'} options={enumOptions(CUSTOMER_STATUS_LABEL)} />
        <ASelect name="sourceCategory" label="Quelle" defaultValue={c?.sourceCategory ?? 'MANUAL'} options={enumOptions(SOURCE_LABEL)} />
        <AInput name="lastContactAt" label="Letzter Kontakt" type="date" defaultValue={toInputDate(c?.lastContactAt)} />
        <AInput name="nextContactAt" label="Nächster Kontakt" type="date" defaultValue={toInputDate(c?.nextContactAt)} />
        <div className="sm:col-span-2">
          <p className="a-label">Erlaubte Kommunikationskanäle</p>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {CHANNELS.map((ch) => (
              <label key={ch.value} className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
                <input type="checkbox" name="allowedChannels[]" value={ch.value} defaultChecked={c?.allowedChannels.includes(ch.value as 'TELEFON')} className="h-4 w-4 accent-[#191919]" />
                {ch.label}
              </label>
            ))}
          </div>
          <p className="mt-2 text-xs text-ink-600">
            Nur Kanäle freigeben, über die die Kontaktaufnahme zulässig ist (z. B. nach einer Anfrage des Betriebs oder bei bestehender Geschäftsbeziehung). Es erfolgt kein automatischer Massenversand.
          </p>
        </div>
        <ATextarea name="channelNote" label="Hinweis zur Kontaktaufnahme" defaultValue={c?.channelNote} rows={2} className="sm:col-span-2" hint="z. B. „Anfrage per Formular am …“ oder „telefonisch gebeten, sich zu melden“." />
      </fieldset>

      <fieldset>
        <legend className="mb-3 font-display text-base font-bold">Interne Notizen</legend>
        <ATextarea name="internalNotes" label="Notizen (nur intern)" defaultValue={c?.internalNotes} rows={4} />
      </fieldset>

      <SubmitButton>{submitLabel}</SubmitButton>
    </AdminForm>
  );
}
