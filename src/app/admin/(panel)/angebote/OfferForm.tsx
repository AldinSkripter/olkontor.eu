'use client';

import Link from 'next/link';
import { AdminForm, AInput, ATextarea, SubmitButton, useFormState } from '@/components/admin/AdminForm';
import { CustomerPicker, type CustomerOption } from '@/components/admin/calendar/CustomerPicker';
import { saveOfferAction } from './actions';

export type OfferFormValues = {
  id?: string;
  inquiryId?: string;
  customerId?: string;
  offerDate: string;
  validUntil: string;
  oilType?: string | null;
  estimatedQuantity?: string | null;
  conditions?: string | null;
  pickupAgreement?: string | null;
  additionalTerms?: string | null;
  notes?: string | null;
};

function Picker({ customers, defaultValue }: { customers: CustomerOption[]; defaultValue?: string }) {
  const st = useFormState();
  return <CustomerPicker options={customers} defaultValue={defaultValue} error={st.fieldErrors?.customerId} />;
}

export function OfferForm({ customers, values, cancelHref }: { customers: CustomerOption[]; values: OfferFormValues; cancelHref: string }) {
  return (
    <AdminForm action={saveOfferAction} className="space-y-5">
      {values.id && <input type="hidden" name="id" value={values.id} />}
      {values.inquiryId && <input type="hidden" name="inquiryId" value={values.inquiryId} />}
      <Picker customers={customers} defaultValue={values.customerId} />
      <div className="grid gap-4 sm:grid-cols-2">
        <AInput name="offerDate" label="Datum" type="date" required defaultValue={values.offerDate} />
        <AInput name="validUntil" label="Gültig bis" type="date" defaultValue={values.validUntil} hint="Vorschlag: 30 Tage ab Angebotsdatum – frei anpassbar." />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <AInput name="oilType" label="Art des Öls" defaultValue={values.oilType} maxLength={200} placeholder="z. B. Gebrauchtes Frittieröl" />
        <AInput name="estimatedQuantity" label="Geschätzte Menge" defaultValue={values.estimatedQuantity} maxLength={200} placeholder="z. B. ca. 100–200 Liter pro Monat" />
      </div>
      <ATextarea
        name="conditions"
        label="Individuelle Ankaufskonditionen"
        defaultValue={values.conditions}
        rows={7}
        hint="Freitext – es werden keine Preise oder Konditionen automatisch vorgegeben. Zeilen mit „- “ werden als Aufzählung gesetzt. Pflicht für den Versand."
      />
      <ATextarea name="pickupAgreement" label="Abholvereinbarung" defaultValue={values.pickupAgreement} rows={4} hint="z. B. Rhythmus, Terminabsprache, Bereitstellung der Behälter." />
      <ATextarea name="additionalTerms" label="Zusätzliche Bedingungen" defaultValue={values.additionalTerms} rows={4} hint="Hier können Sie z. B. einen Hinweis zur Unverbindlichkeit ergänzen, falls gewünscht." />
      <ATextarea name="notes" label="Interne Notizen" defaultValue={values.notes} rows={3} hint="Erscheinen nicht im Angebot." />
      <div className="flex flex-wrap items-center gap-3 border-t border-ink-100 pt-5">
        <SubmitButton>{values.id ? 'Entwurf speichern' : 'Entwurf anlegen'}</SubmitButton>
        <Link href={cancelHref} className="btn btn-outline btn-sm">
          Abbrechen
        </Link>
      </div>
    </AdminForm>
  );
}
