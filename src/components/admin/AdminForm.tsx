'use client';

import { createContext, startTransition, useActionState, useContext, useEffect, useId, useRef, type ReactNode } from 'react';
import { useFormStatus } from 'react-dom';
import { initialState, type ActionState } from '@/lib/admin/form';
import { IconAlert, IconCheck } from '@/components/ui/icons';
import { Spinner } from '@/components/ui/form';

const Ctx = createContext<ActionState>(initialState);
const PendingCtx = createContext(false);

/** Formular für Server Actions mit Fehler-/Erfolgsanzeige. Felder lesen ihre Fehler über den Kontext. */
export function AdminForm({
  action,
  children,
  className = 'space-y-5',
  resetOnSuccess,
  onSuccessRedirect,
  quiet,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  children: ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  onSuccessRedirect?: string;
  /** Keine Erfolgsmeldung oberhalb anzeigen (z. B. bei Inline-Formularen) */
  quiet?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, initialState);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok && resetOnSuccess) ref.current?.reset();
    if (state.ok && onSuccessRedirect) window.location.assign(onSuccessRedirect);
  }, [state, resetOnSuccess, onSuccessRedirect]);

  // Bewusst per onSubmit statt <form action>: React 19 setzt Formulare nach einer Action automatisch zurück –
  // dabei gingen bei Validierungsfehlern alle eingegebenen Werte verloren.
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
    const fd = new FormData(e.currentTarget, submitter);
    startTransition(() => formAction(fd));
  }

  return (
    <Ctx.Provider value={state}>
      <PendingCtx.Provider value={pending}>
      <form ref={ref} method="post" onSubmit={onSubmit} className={className} noValidate>
        {state.error && (
          <div role="alert" className="flex gap-3 border-l-4 border-danger-600 bg-danger-100 p-3 text-sm font-semibold text-danger-600">
            <IconAlert width={20} height={20} className="mt-0.5 shrink-0" /> {state.error}
          </div>
        )}
        {state.ok && state.message && !quiet && (
          <div role="status" className="flex gap-3 border-l-4 border-gold-500 bg-gold-50 p-3 text-sm font-semibold text-ink-900">
            <IconCheck width={20} height={20} className="mt-0.5 shrink-0 text-gold-700" /> {state.message}
          </div>
        )}
        {children}
      </form>
      </PendingCtx.Provider>
    </Ctx.Provider>
  );
}

export function useFormState() {
  return useContext(Ctx);
}

export function SubmitButton({ children, className = 'btn btn-primary btn-sm', pendingLabel }: { children: ReactNode; className?: string; pendingLabel?: string }) {
  const status = useFormStatus();
  const formPending = useContext(PendingCtx);
  const pending = status.pending || formPending;
  return (
    <button type="submit" className={className} disabled={pending} aria-busy={pending}>
      {pending ? (
        <>
          <Spinner /> {pendingLabel ?? 'Wird gespeichert …'}
        </>
      ) : (
        children
      )}
    </button>
  );
}

type FieldBase = { name: string; label: string; hint?: string; required?: boolean; className?: string };

/** Eindeutige ID je Feld (mehrere Formulare mit gleichen Feldnamen auf einer Seite). */
function useFieldId(name: string) {
  return `f-${name}-${useId().replace(/:/g, '')}`;
}

function FieldWrap({ id, label, hint, required, children, error, className = '' }: FieldBase & { id: string; children: ReactNode; error?: string }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="a-label">
        {label}
        {required && <span aria-hidden="true" className="text-danger-600"> *</span>}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-ink-600">{hint}</p>}
      {error && (
        <p id={`${id}-err`} className="mt-1 text-xs font-bold text-danger-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function AInput({
  name,
  label,
  hint,
  required,
  className,
  defaultValue,
  type = 'text',
  ...rest
}: FieldBase & { defaultValue?: string | number | null; type?: string } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'name' | 'defaultValue' | 'type' | 'className'>) {
  const st = useFormState();
  const error = st.fieldErrors?.[name];
  const id = useFieldId(name);
  return (
    <FieldWrap id={id} name={name} label={label} hint={hint} required={required} error={error} className={className}>
      <input
        id={id}
        name={name}
        type={type}
        defaultValue={defaultValue ?? ''}
        className="a-input"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-err` : undefined}
        {...rest}
      />
    </FieldWrap>
  );
}

export function ATextarea({
  name,
  label,
  hint,
  required,
  className,
  defaultValue,
  rows = 4,
}: FieldBase & { defaultValue?: string | null; rows?: number }) {
  const st = useFormState();
  const error = st.fieldErrors?.[name];
  const id = useFieldId(name);
  return (
    <FieldWrap id={id} name={name} label={label} hint={hint} required={required} error={error} className={className}>
      <textarea
        id={id}
        name={name}
        rows={rows}
        defaultValue={defaultValue ?? ''}
        className="a-input"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-err` : undefined}
      />
    </FieldWrap>
  );
}

export function ASelect({
  name,
  label,
  hint,
  required,
  className,
  defaultValue,
  options,
  placeholder,
  value,
  onChange,
}: FieldBase & {
  defaultValue?: string | null;
  options: { value: string; label: string }[];
  placeholder?: string;
  value?: string;
  onChange?: React.ChangeEventHandler<HTMLSelectElement>;
}) {
  const st = useFormState();
  const error = st.fieldErrors?.[name];
  const id = useFieldId(name);
  return (
    <FieldWrap id={id} name={name} label={label} hint={hint} required={required} error={error} className={className}>
      <select
        id={id}
        name={name}
        defaultValue={value === undefined ? defaultValue ?? '' : undefined}
        value={value}
        onChange={onChange}
        className="a-input"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-err` : undefined}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </FieldWrap>
  );
}

export function ACheckbox({ name, label, hint, defaultChecked, className = '' }: { name: string; label: string; hint?: string; defaultChecked?: boolean; className?: string }) {
  return (
    <div className={className}>
      <label className="flex cursor-pointer items-start gap-3 text-sm font-semibold">
        <input type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-0.5 h-4 w-4 shrink-0 accent-[#191919]" />
        <span>
          {label}
          {hint && <span className="mt-0.5 block text-xs font-normal text-ink-600">{hint}</span>}
        </span>
      </label>
    </div>
  );
}
