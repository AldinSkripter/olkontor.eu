'use client';

import { useId, useState, type ReactNode } from 'react';
import { useFormState } from './AdminForm';
import { IconEye, IconEyeOff } from '@/components/ui/icons';

/** Eingabefeld für Anmelde-Seiten: Icon links, optional Passwort-Anzeige, Fehlertext, große Touch-Fläche */
export function AuthField({
  name,
  label,
  icon,
  type = 'text',
  autoComplete,
  autoFocus,
  required,
  hint,
  inputMode,
}: {
  name: string;
  label: string;
  icon: ReactNode;
  type?: 'text' | 'email' | 'password';
  autoComplete?: string;
  autoFocus?: boolean;
  required?: boolean;
  hint?: string;
  inputMode?: 'text' | 'numeric' | 'email';
}) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const error = useFormState().fieldErrors?.[name];
  const isPassword = type === 'password';
  return (
    <div>
      <label htmlFor={id} className="a-label">
        {label}
      </label>
      <div className="relative">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" aria-hidden="true">
          {icon}
        </span>
        <input
          id={id}
          name={name}
          type={isPassword && shown ? 'text' : type}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          required={required}
          inputMode={inputMode}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
          className={`a-input !min-h-12 !pl-11 ${isPassword ? '!pr-12' : ''}`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShown((s) => !s)}
            aria-label={shown ? 'Passwort verbergen' : 'Passwort anzeigen'}
            aria-pressed={shown}
            className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center text-ink-600 hover:text-ink-950"
          >
            {shown ? <IconEyeOff width={20} height={20} /> : <IconEye width={20} height={20} />}
          </button>
        )}
      </div>
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-ink-600">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-err`} role="alert" className="mt-1 text-xs font-bold text-danger-600">
          {error}
        </p>
      )}
    </div>
  );
}
