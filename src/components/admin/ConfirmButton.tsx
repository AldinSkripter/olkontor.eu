'use client';

import { useRef, type ReactNode } from 'react';

/** Button mit Bestätigungsdialog (natives <dialog>, tastaturbedienbar). Führt `action` (Server Action) erst nach Bestätigung aus. */
export function ConfirmButton({
  action,
  children,
  title,
  text,
  confirmLabel = 'Ja, fortfahren',
  className = 'btn btn-outline btn-sm',
  danger,
  hidden,
}: {
  action: (formData: FormData) => void | Promise<void>;
  children: ReactNode;
  title: string;
  text?: string;
  confirmLabel?: string;
  className?: string;
  danger?: boolean;
  /** Versteckte Felder, die mitgesendet werden (z. B. id) */
  hidden?: Record<string, string>;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className={className} onClick={() => ref.current?.showModal()}>
        {children}
      </button>
      <dialog ref={ref} className="m-auto w-[min(28rem,92vw)] border border-ink-300 bg-white p-0 shadow-pop backdrop:bg-black/50" aria-labelledby="cd-title">
        <form action={action} className="p-6">
          {Object.entries(hidden ?? {}).map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
          <h2 id="cd-title" className="font-display text-xl font-bold">
            {title}
          </h2>
          {text && <p className="mt-2 text-sm text-ink-700">{text}</p>}
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" className="btn btn-outline btn-sm" onClick={() => ref.current?.close()}>
              Abbrechen
            </button>
            <button type="submit" className={`btn btn-sm ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={() => ref.current?.close()}>
              {confirmLabel}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
