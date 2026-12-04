'use client';

import { useEffect, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { AdminForm, useFormState } from '@/components/admin/AdminForm';
import { Spinner } from '@/components/ui/form';
import type { ActionState } from '@/lib/admin/form';
import type { FieldDef, ItemFieldDef } from '@/lib/content/types';
import { MediaPicker, type MediaPreview } from './MediaPicker';

type Values = Record<string, unknown>;
type Item = Record<string, string>;

const COUNTERS: Record<string, { max: number; label: string }> = {
  metaTitle: { max: 60, label: 'empfohlen bis 60' },
  metaDescription: { max: 160, label: 'empfohlen bis 160' },
};

function Counter({ field, value }: { field: string; value: string }) {
  const c = COUNTERS[field];
  if (!c) return null;
  return (
    <span className={`num-tabular text-xs ${value.length > c.max ? 'font-bold text-danger-600' : 'text-ink-600'}`}>
      {value.length} Zeichen ({c.label})
    </span>
  );
}

function FieldError({ name }: { name: string }) {
  const st = useFormState();
  const e = st.fieldErrors?.[name];
  return e ? (
    <p role="alert" className="mt-1 text-xs font-bold text-danger-600">
      {e}
    </p>
  ) : null;
}

function ItemsField({
  fieldKey,
  def,
  value,
  onChange,
}: {
  fieldKey: string;
  def: Extract<FieldDef, { type: 'items' }>;
  value: Item[];
  onChange: (v: Item[]) => void;
}) {
  const label = def.itemLabel ?? 'Eintrag';
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  const blank = () => Object.fromEntries(Object.keys(def.itemFields).map((k) => [k, ''])) as Item;
  return (
    <div>
      <ol className="space-y-3">
        {value.map((it, i) => (
          <li key={i} className="border border-ink-200 bg-ivory-50">
            <div className="flex items-center justify-between gap-2 border-b border-ink-200 px-3 py-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-ink-600">
                {label} {i + 1}
              </span>
              <span className="flex gap-1">
                <button type="button" className="btn btn-outline btn-sm !min-h-8 !px-2.5" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`${label} ${i + 1} nach oben`}>
                  ↑
                </button>
                <button type="button" className="btn btn-outline btn-sm !min-h-8 !px-2.5" onClick={() => move(i, 1)} disabled={i === value.length - 1} aria-label={`${label} ${i + 1} nach unten`}>
                  ↓
                </button>
                <button type="button" className="btn btn-outline btn-sm !min-h-8 !px-2.5 hover:!bg-danger-600" onClick={() => onChange(value.filter((_, k) => k !== i))} aria-label={`${label} ${i + 1} entfernen`}>
                  ✕
                </button>
              </span>
            </div>
            <div className="grid gap-3 p-3 sm:grid-cols-2">
              {(Object.entries(def.itemFields) as [string, ItemFieldDef][]).map(([k, f]) => {
                const id = `${fieldKey}-${i}-${k}`;
                const set = (v: string) => onChange(value.map((row, r) => (r === i ? { ...row, [k]: v } : row)));
                return (
                  <div key={k} className={f.type === 'textarea' ? 'sm:col-span-2' : ''}>
                    <label htmlFor={id} className="a-label">
                      {f.label}
                    </label>
                    {f.type === 'textarea' ? (
                      <textarea id={id} className="a-input" rows={3} value={it[k] ?? ''} onChange={(e) => set(e.target.value)} />
                    ) : (
                      <input id={id} className="a-input" value={it[k] ?? ''} onChange={(e) => set(e.target.value)} />
                    )}
                  </div>
                );
              })}
            </div>
          </li>
        ))}
      </ol>
      {value.length === 0 && <p className="text-sm text-ink-600">Noch keine Einträge.</p>}
      <button type="button" className="btn btn-outline btn-sm mt-3" onClick={() => onChange([...value, blank()])}>
        + {label} hinzufügen
      </button>
    </div>
  );
}

function IntentButton({ intent, children, className = 'btn btn-outline btn-sm', disabled, title, onClick }: { intent: string; children: React.ReactNode; className?: string; disabled?: boolean; title?: string; onClick?: React.MouseEventHandler<HTMLButtonElement> }) {
  const { pending, data } = useFormStatus();
  const mine = pending && data?.get('intent') === intent;
  return (
    <button type="submit" name="intent" value={intent} className={className} disabled={disabled || pending} title={title} onClick={onClick} aria-busy={mine}>
      {mine ? (
        <>
          <Spinner /> Wird verarbeitet …
        </>
      ) : (
        children
      )}
    </button>
  );
}

function SaveBar({ hasDraft, isPublished, canReset }: { hasDraft: boolean; isPublished: boolean; canReset: boolean }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-2 border-t border-ink-200 bg-white/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
      <IntentButton intent="save">Entwurf speichern</IntentButton>
      <IntentButton intent="publish" className="btn btn-primary btn-sm">
        Speichern &amp; veröffentlichen
      </IntentButton>
      <span className="mx-1 hidden h-6 w-px bg-ink-200 sm:block" />
      <IntentButton intent="discard" disabled={!hasDraft} title={hasDraft ? '' : 'Kein Entwurf vorhanden'}>
        Entwurf verwerfen
      </IntentButton>
      <IntentButton
        intent="reset"
        disabled={!canReset}
        onClick={(e) => {
          if (!confirm('Alle Änderungen dieser Gruppe löschen und auf die Standardtexte zurücksetzen?')) e.preventDefault();
        }}
      >
        Auf Standard zurücksetzen
      </IntentButton>
      <span className="ml-auto text-xs text-ink-600">{hasDraft ? 'Ungespeicherter Entwurf vorhanden' : isPublished ? 'Veröffentlicht' : 'Standardtexte aktiv'}</span>
    </div>
  );
}

export function ContentEditor({
  groupKey,
  fields,
  initial,
  previews: initialPreviews,
  hasDraft,
  isPublished,
  action,
}: {
  groupKey: string;
  fields: Record<string, FieldDef>;
  initial: Values;
  previews: Record<string, MediaPreview>;
  hasDraft: boolean;
  isPublished: boolean;
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
}) {
  const [values, setValues] = useState<Values>(initial);
  const [previews, setPreviews] = useState(initialPreviews);
  const [dirty, setDirty] = useState(false);
  const set = (k: string, v: unknown) => {
    setValues((s) => ({ ...s, [k]: v }));
    setDirty(true);
  };

  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  return (
    <AdminForm action={action} className="space-y-6" >
      <input type="hidden" name="key" value={groupKey} />
      <input type="hidden" name="values" value={JSON.stringify(values)} />
      <div className="space-y-6">
        {(Object.entries(fields) as [string, FieldDef][]).map(([k, f]) => {
          const id = `cf-${k}`;
          const v = values[k];
          return (
            <div key={k} className="a-card a-card-pad">
              {f.type === 'bool' ? (
                <label className="flex cursor-pointer items-start gap-3 text-sm font-semibold">
                  <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#191919]" checked={v === true} onChange={(e) => set(k, e.target.checked)} />
                  <span>
                    {f.label}
                    {f.help && <span className="mt-0.5 block text-xs font-normal text-ink-600">{f.help}</span>}
                  </span>
                </label>
              ) : f.type === 'image' ? (
                <MediaPicker
                  label={f.label}
                  value={String(v ?? '')}
                  preview={previews[String(v ?? '')]}
                  help={f.help}
                  onChange={(ref, p) => {
                    set(k, ref);
                    if (p) setPreviews((s) => ({ ...s, [ref]: p }));
                  }}
                />
              ) : f.type === 'items' ? (
                <>
                  <p className="a-label">{f.label}</p>
                  {f.help && <p className="mb-2 text-xs text-ink-600">{f.help}</p>}
                  <ItemsField fieldKey={k} def={f} value={(v as Item[]) ?? []} onChange={(n) => set(k, n)} />
                </>
              ) : (
                <>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <label htmlFor={id} className="a-label !mb-0">
                      {f.label}
                    </label>
                    <Counter field={k} value={String(v ?? '')} />
                  </div>
                  {f.type === 'textarea' ? (
                    <textarea id={id} className="a-input mt-1.5" rows={f.rows ?? 5} value={String(v ?? '')} onChange={(e) => set(k, e.target.value)} />
                  ) : (
                    <input id={id} className="a-input mt-1.5" value={String(v ?? '')} onChange={(e) => set(k, e.target.value)} />
                  )}
                  {f.help && <p className="mt-1 text-xs text-ink-600">{f.help}</p>}
                  {f.type === 'textarea' && <p className="mt-1 text-xs text-ink-400">Format: Absätze durch Leerzeile · **fett** · Listen mit „- “</p>}
                </>
              )}
              <FieldError name={k} />
            </div>
          );
        })}
      </div>
      <SaveBar hasDraft={hasDraft} isPublished={isPublished} canReset={hasDraft || isPublished} />
    </AdminForm>
  );
}
