import Link from 'next/link';
import type { ReactNode } from 'react';

export type FilterField =
  | { kind: 'text'; name: string; label: string; placeholder?: string; value?: string }
  | { kind: 'select'; name: string; label: string; value?: string; options: { value: string; label: string }[] }
  | { kind: 'date'; name: string; label: string; value?: string };

/** Filterleiste als GET-Formular (funktioniert ohne JavaScript; Zustand steckt in der URL). */
export function FilterBar({ fields, action, reset, extra }: { fields: FilterField[]; action: string; reset: string; extra?: ReactNode }) {
  return (
    <form method="get" action={action} className="a-card mb-4 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] lg:items-end" role="search">
      {fields.map((f) => (
        <div key={f.name} className={f.kind === 'text' ? 'sm:col-span-2 lg:col-span-1 lg:min-w-[14rem]' : ''}>
          <label htmlFor={`flt-${f.name}`} className="a-label">
            {f.label}
          </label>
          {f.kind === 'select' ? (
            <select id={`flt-${f.name}`} name={f.name} defaultValue={f.value ?? ''} className="a-input">
              <option value="">Alle</option>
              {f.options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          ) : (
            <input
              id={`flt-${f.name}`}
              name={f.name}
              type={f.kind === 'date' ? 'date' : 'search'}
              defaultValue={f.value ?? ''}
              placeholder={f.kind === 'text' ? f.placeholder : undefined}
              className="a-input"
            />
          )}
        </div>
      ))}
      <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-1">
        <button type="submit" className="btn btn-dark btn-sm">
          Filtern
        </button>
        <Link href={reset} className="btn btn-outline btn-sm">
          Zurücksetzen
        </Link>
        {extra}
      </div>
    </form>
  );
}

/** Sortierbare Tabellenüberschrift (Link, der sort/dir in der URL umschaltet) */
export function SortTh({
  label,
  field,
  sort,
  dir,
  baseHref,
  params,
  className = '',
}: {
  label: string;
  field: string;
  sort: string;
  dir: 'asc' | 'desc';
  baseHref: string;
  params: Record<string, string | undefined>;
  className?: string;
}) {
  const active = sort === field;
  const nextDir = active && dir === 'desc' ? 'asc' : 'desc';
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
  sp.set('sort', field);
  sp.set('dir', nextDir);
  return (
    <th scope="col" className={className} aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : undefined}>
      <Link href={`${baseHref}?${sp}`} className="inline-flex items-center gap-1 hover:text-ink-950">
        {label}
        <span aria-hidden="true" className={active ? 'text-gold-700' : 'text-ink-300'}>
          {active ? (dir === 'asc' ? '▲' : '▼') : '↕'}
        </span>
      </Link>
    </th>
  );
}

/** Aktuelle Filter als Parameter-Objekt (für Pagination und Sortierlinks) */
export function paramsOf(p: { q?: string; status?: string; source?: string; type?: string; city?: string; from?: string; to?: string; sort?: string; dir?: string }) {
  return { q: p.q, status: p.status, quelle: p.source, art: p.type, ort: p.city, von: p.from, bis: p.to };
}
