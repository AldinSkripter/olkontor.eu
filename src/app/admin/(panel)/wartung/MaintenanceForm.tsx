'use client';

import { useState } from 'react';
import { AdminForm, AInput, ATextarea, SubmitButton } from '@/components/admin/AdminForm';
import { saveMaintenanceAction } from './actions';

export function MaintenanceForm({ enabled, title, message, until }: { enabled: boolean; title: string; message: string; until: string }) {
  const [on, setOn] = useState(enabled);
  return (
    <AdminForm action={saveMaintenanceAction} className="space-y-5">
      <div className={`border-2 p-4 ${on ? 'border-gold-500 bg-gold-50' : 'border-ink-200 bg-white'}`}>
        <label className="flex cursor-pointer items-start gap-3">
          <input type="checkbox" name="enabled" checked={on} onChange={(e) => setOn(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-[#191919]" />
          <span>
            <span className="block font-display text-lg font-bold">Wartungsmodus {on ? 'AKTIV' : 'aus'}</span>
            <span className="mt-0.5 block text-sm text-ink-700">
              Besucher sehen eine Wartungsseite mit Ihrem Logo (HTTP-Status 503, damit Google die Seite nicht als „weg“ wertet). Formulare werden pausiert. Admin-Bereich, Impressum und
              Datenschutz bleiben erreichbar. Wer im Admin angemeldet ist, sieht die Website weiterhin normal.
            </span>
          </span>
        </label>
      </div>
      <AInput name="title" label="Überschrift" defaultValue={title} required maxLength={120} />
      <ATextarea name="message" label="Nachricht an die Besucher" defaultValue={message} rows={4} hint="Maximal 600 Zeichen. Telefon und E-Mail werden automatisch darunter angezeigt." />
      <AInput name="until" label="Voraussichtlich wieder online (optional)" defaultValue={until} placeholder="z. B. heute, 18:00 Uhr" maxLength={120} />
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton className="btn btn-primary">Speichern</SubmitButton>
        <a href="/wartung" target="_blank" rel="noreferrer" className="btn btn-outline">
          Wartungsseite ansehen
        </a>
      </div>
    </AdminForm>
  );
}
