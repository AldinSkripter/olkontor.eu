'use client';

import { useId, useMemo, useState } from 'react';

export type CustomerOption = { id: string; label: string; street: string; postalCode: string; city: string };

/** Kunde per Suchfeld filtern und aus der Liste wählen (funktioniert mit Tastatur und Screenreader). */
export function CustomerPicker({
  name = 'customerId',
  options,
  defaultValue,
  error,
  onChange,
  label = 'Kunde',
}: {
  name?: string;
  options: CustomerOption[];
  defaultValue?: string;
  error?: string;
  onChange?: (opt: CustomerOption | null) => void;
  label?: string;
}) {
  const id = useId();
  const [query, setQuery] = useState('');
  const [value, setValue] = useState(defaultValue ?? '');
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? options.filter((o) => o.label.toLowerCase().includes(q)) : options;
    // Gewählten Eintrag immer sichtbar halten
    const sel = options.find((o) => o.id === value);
    return sel && !list.includes(sel) ? [sel, ...list] : list;
  }, [options, query, value]);

  return (
    <div>
      <label htmlFor={`${id}-q`} className="a-label">
        {label} <span aria-hidden="true" className="text-danger-600">*</span>
      </label>
      <input id={`${id}-q`} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Kunden suchen (Name, Nummer, Ort) …" className="a-input mb-2" autoComplete="off" />
      <select
        id={`${id}-s`}
        name={name}
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          onChange?.(options.find((o) => o.id === e.target.value) ?? null);
        }}
        className="a-input"
        aria-label={`${label} auswählen`}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-err` : undefined}
        aria-required
      >
        <option value="">– bitte wählen –</option>
        {filtered.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
      <p className="mt-1 text-xs text-ink-600" aria-live="polite">
        {query ? `${filtered.length} Treffer` : `${options.length} Kunden`}
      </p>
      {error && (
        <p id={`${id}-err`} className="mt-1 text-xs font-bold text-danger-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
