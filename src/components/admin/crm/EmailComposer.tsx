'use client';

import { useState } from 'react';
import { AdminForm, SubmitButton, useFormState } from '@/components/admin/AdminForm';
import { sendMailAction } from '@/app/admin/(panel)/kunden/mail-actions';

export type ComposerTemplate = { key: string; name: string; subject: string; body: string };

function Fields({ templates }: { templates: ComposerTemplate[] }) {
  const st = useFormState();
  const [key, setKey] = useState(templates[0]?.key ?? '');
  const [subject, setSubject] = useState(templates[0]?.subject ?? '');
  const [body, setBody] = useState(templates[0]?.body ?? '');
  const choose = (k: string) => {
    const t = templates.find((x) => x.key === k);
    if (!t) return;
    setKey(k);
    setSubject(t.subject);
    setBody(t.body);
  };
  return (
    <>
      {templates.length > 1 && (
        <div>
          <label htmlFor="mail-template" className="a-label">
            Vorlage
          </label>
          <select id="mail-template" className="a-input" value={key} onChange={(e) => choose(e.target.value)}>
            {templates.map((t) => (
              <option key={t.key} value={t.key}>
                {t.name}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-ink-600">Beim Wechseln der Vorlage wird der Text unten ersetzt.</p>
        </div>
      )}
      <div>
        <label htmlFor="mail-subject" className="a-label">
          Betreff
        </label>
        <input id="mail-subject" name="subject" className="a-input" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={200} aria-invalid={st.fieldErrors?.subject ? true : undefined} />
        {st.fieldErrors?.subject && <p className="mt-1 text-xs font-bold text-danger-600">{st.fieldErrors.subject}</p>}
      </div>
      <div>
        <label htmlFor="mail-body" className="a-label">
          Text
        </label>
        <textarea id="mail-body" name="body" className="a-input" rows={12} value={body} onChange={(e) => setBody(e.target.value)} maxLength={8000} aria-invalid={st.fieldErrors?.body ? true : undefined} />
        {st.fieldErrors?.body ? (
          <p className="mt-1 text-xs font-bold text-danger-600">{st.fieldErrors.body}</p>
        ) : (
          <p className="mt-1 text-xs text-ink-600">Absätze durch Leerzeile trennen, **fett** möglich. Logo, Kontaktdaten und rechtliche Angaben werden automatisch ergänzt.</p>
        )}
      </div>
    </>
  );
}

export function EmailComposer({ target, id, to, templates }: { target: 'customer' | 'inquiry' | 'message'; id: string; to: string; templates: ComposerTemplate[] }) {
  return (
    <AdminForm action={sendMailAction} className="space-y-4">
      <input type="hidden" name="target" value={target} />
      <input type="hidden" name="id" value={id} />
      <p className="text-sm">
        <span className="font-bold">An:</span> {to}
      </p>
      <Fields templates={templates} />
      <SubmitButton pendingLabel="Wird gesendet …">E-Mail senden</SubmitButton>
    </AdminForm>
  );
}
