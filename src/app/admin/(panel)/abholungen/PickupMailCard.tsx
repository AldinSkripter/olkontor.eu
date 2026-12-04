'use client';

import { useState } from 'react';
import { AdminForm, AInput, ATextarea, SubmitButton } from '@/components/admin/AdminForm';
import { sendPickupMailAction } from './actions';

export type MailPreview = { subject: string; body: string; text: string; renderedSubject: string };

/** E-Mail an den Kunden: Vorlage wählen, Text prüfen/anpassen, senden. */
export function PickupMailCard({
  id,
  previews,
  previousTerm,
  defaultKind,
}: {
  id: string;
  previews: Record<'confirmed' | 'changed', MailPreview>;
  previousTerm?: string;
  defaultKind: 'confirmed' | 'changed';
}) {
  const [kind, setKind] = useState<'confirmed' | 'changed'>(defaultKind);
  const p = previews[kind];
  return (
    <AdminForm action={sendPickupMailAction} className="space-y-4">
      <input type="hidden" name="id" value={id} />
      <div className="space-y-1">
        <label htmlFor="f-kind" className="a-label">
          Vorlage
        </label>
        <select id="f-kind" name="kind" className="a-input" value={kind} onChange={(e) => setKind(e.target.value as 'confirmed' | 'changed')}>
          <option value="confirmed">Abholtermin bestätigt</option>
          <option value="changed">Abholtermin geändert</option>
        </select>
      </div>
      {kind === 'changed' && <AInput key="prev" name="previousTerm" label="Bisheriger Termin (optional)" defaultValue={previousTerm} hint="Erscheint in der Terminübersicht der E-Mail." />}
      <AInput key={`s-${kind}`} name="subject" label="Betreff" defaultValue={p.subject} maxLength={300} />
      <ATextarea key={`b-${kind}`} name="body" label="Text" defaultValue={p.body} rows={11} hint="Platzhalter wie {{name}}, {{termin}} und {{zusammenfassung}} werden beim Versand automatisch ersetzt." />
      <details className="rounded-sm border border-ink-200 bg-ivory-100 p-3 text-sm">
        <summary className="cursor-pointer font-bold">Vorschau (Standardvorlage mit Terminangaben)</summary>
        <p className="mt-3 text-xs font-bold uppercase tracking-wide text-ink-600">Betreff</p>
        <p>{p.renderedSubject}</p>
        <p className="mt-3 text-xs font-bold uppercase tracking-wide text-ink-600">Text</p>
        <pre className="mt-1 whitespace-pre-wrap font-sans text-[0.85rem] leading-relaxed">{p.text}</pre>
        <p className="mt-3 text-xs text-ink-600">Die Vorschau zeigt die gespeicherte Vorlage; Ihre Änderungen oben werden beim Versand verwendet.</p>
      </details>
      <SubmitButton pendingLabel="Wird gesendet …">E-Mail senden</SubmitButton>
    </AdminForm>
  );
}
