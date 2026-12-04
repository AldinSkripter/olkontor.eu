'use client';

import { useEffect, useRef, useState } from 'react';
import { ACheckbox, AdminForm, SubmitButton, useFormState } from '@/components/admin/AdminForm';
import { previewTemplateAction, saveTemplateAction, sendTestMailAction } from '@/app/admin/(panel)/email/actions';

function Fields({ keyName, subject, body, setSubject, setBody, enabled, locked }: { keyName: string; subject: string; body: string; setSubject: (v: string) => void; setBody: (v: string) => void; enabled: boolean; locked: boolean }) {
  const st = useFormState();
  const e = st.fieldErrors ?? {};
  return (
    <>
      <input type="hidden" name="key" value={keyName} />
      <div>
        <label htmlFor="f-subject" className="a-label">Betreff</label>
        <input id="f-subject" name="subject" className="a-input" value={subject} onChange={(ev) => setSubject(ev.target.value)} aria-invalid={e.subject ? true : undefined} maxLength={200} />
        {e.subject && <p className="mt-1 text-xs font-bold text-danger-600" role="alert">{e.subject}</p>}
      </div>
      <div>
        <label htmlFor="f-body" className="a-label">Text</label>
        <textarea id="f-body" name="body" className="a-input font-mono text-[0.85rem]" rows={16} value={body} onChange={(ev) => setBody(ev.target.value)} aria-invalid={e.body ? true : undefined} maxLength={8000} />
        {e.body && <p className="mt-1 text-xs font-bold text-danger-600" role="alert">{e.body}</p>}
        <p className="mt-1 text-xs text-ink-600">Absätze durch Leerzeile trennen, **fett**, Listen mit „- “. Platzhalter in doppelten geschweiften Klammern. Buttons: <code>[[button:Beschriftung|{'{{link}}'}]]</code>.</p>
      </div>
      {locked ? (
        <p className="text-sm text-ink-600">Diese Systemvorlage ist immer aktiv.</p>
      ) : (
        <ACheckbox name="enabled" label="Vorlage aktiv" hint="Deaktivierte Vorlagen werden nicht versendet." defaultChecked={enabled} />
      )}
    </>
  );
}

export function TemplateEditor({ keyName, initialSubject, initialBody, enabled, locked }: { keyName: string; initialSubject: string; initialBody: string; enabled: boolean; locked: boolean }) {
  const [subject, setSubject] = useState(initialSubject);
  const [body, setBody] = useState(initialBody);
  const [preview, setPreview] = useState<{ subject: string; html: string }>({ subject: '', html: '' });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      previewTemplateAction(keyName, subject, body).then(setPreview).catch(() => undefined);
    }, 350);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [keyName, subject, body]);

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <div className="space-y-4">
        <AdminForm action={saveTemplateAction}>
          <Fields keyName={keyName} subject={subject} body={body} setSubject={setSubject} setBody={setBody} enabled={enabled} locked={locked} />
          <SubmitButton>Vorlage speichern</SubmitButton>
        </AdminForm>
        <AdminForm action={sendTestMailAction} className="border-t border-ink-100 pt-4">
          <input type="hidden" name="key" value={keyName} />
          <input type="hidden" name="subject" value={subject} />
          <input type="hidden" name="body" value={body} />
          <SubmitButton className="btn btn-outline btn-sm" pendingLabel="Sende …">Testmail an mich senden</SubmitButton>
        </AdminForm>
      </div>
      <div>
        <p className="a-label">Vorschau (mit Beispieldaten)</p>
        <p className="mb-2 truncate rounded-sm border border-ink-200 bg-white px-3 py-2 text-sm"><span className="text-ink-600">Betreff: </span><strong>{preview.subject || '…'}</strong></p>
        <iframe title="E-Mail-Vorschau" sandbox="" srcDoc={preview.html} className="h-[42rem] w-full border border-ink-200 bg-white" />
      </div>
    </div>
  );
}
