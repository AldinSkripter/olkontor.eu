'use client';

import { useState } from 'react';
import { ACheckbox, AdminForm, AInput, ATextarea, SubmitButton } from '@/components/admin/AdminForm';
import { saveChecklistItemAction } from '@/app/admin/(panel)/einrichtung/actions';

export function ChecklistItemForm({ id, valueLabel, done, value, note }: { id: string; valueLabel?: string; done: boolean; value: string; note: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-3">
      <button type="button" className="text-sm font-bold underline decoration-gold-500 decoration-2 underline-offset-4" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {open ? 'Schließen' : done ? 'Bestätigung ändern' : 'Bestätigen / Notiz'}
      </button>
      {open && (
        <AdminForm action={saveChecklistItemAction} className="mt-3 space-y-3 border-l-2 border-gold-500 pl-4">
          <input type="hidden" name="id" value={id} />
          {valueLabel && <AInput name="value" label={valueLabel} defaultValue={value} />}
          <ATextarea name="note" label="Interne Notiz (optional)" defaultValue={note} rows={2} />
          <ACheckbox name="done" label="Dieser Punkt ist geklärt und bestätigt" defaultChecked={done} />
          <SubmitButton className="btn btn-dark btn-sm">Speichern</SubmitButton>
        </AdminForm>
      )}
    </div>
  );
}
