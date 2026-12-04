'use client';

import { useId, useMemo, useState } from 'react';
import { RichText } from '@/components/ui/RichText';
import { IconMinus, IconPlus } from '@/components/ui/icons';

export type FaqEntry = { id: string; question: string; answer: string; category: string };

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ß/g, 'ss');

type Labels = { searchLabel: string; searchPlaceholder: string; allLabel: string; generalLabel: string; noResultsTitle: string; noResultsText: string };

/** Suche + Kategorien + Akkordeon. Filtert ohne Neuladen; Trefferzahl wird per aria-live angekündigt. */
export function FaqExplorer({ faqs, labels, phone, phoneHref }: { faqs: FaqEntry[]; labels: Labels; phone: string; phoneHref: string }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<string>('__all');
  const inputId = useId();

  const categories = useMemo(() => {
    const map = new Map<string, number>();
    for (const f of faqs) map.set(f.category || '', (map.get(f.category || '') ?? 0) + 1);
    return [...map.entries()].sort(([a], [b]) => (a === '' ? -1 : b === '' ? 1 : a.localeCompare(b, 'de')));
  }, [faqs]);

  const query = norm(q.trim());
  const visible = useMemo(
    () =>
      faqs.filter((f) => {
        if (cat !== '__all' && (f.category || '') !== cat) return false;
        if (!query) return true;
        return norm(`${f.question} ${f.answer}`).includes(query);
      }),
    [faqs, cat, query],
  );

  const grouped = useMemo(() => {
    const m = new Map<string, FaqEntry[]>();
    for (const f of visible) m.set(f.category || '', [...(m.get(f.category || '') ?? []), f]);
    return [...m.entries()].sort(([a], [b]) => (a === '' ? -1 : b === '' ? 1 : a.localeCompare(b, 'de')));
  }, [visible]);

  const catLabel = (c: string) => c || labels.generalLabel;
  const showChips = categories.length > 1;

  return (
    <div className="grid gap-10 lg:grid-cols-[16rem_1fr] lg:gap-16">
      <div className="lg:sticky lg:top-28 lg:self-start">
        <label htmlFor={inputId} className="label">
          {labels.searchLabel}
        </label>
        <div className="relative">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-600" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-4-4" />
          </svg>
          <input
            id={inputId}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={labels.searchPlaceholder}
            autoComplete="off"
            className="input !pl-11"
          />
        </div>
        <p role="status" aria-live="polite" className="mt-2 text-sm text-ink-600">
          {visible.length} von {faqs.length} {faqs.length === 1 ? 'Frage' : 'Fragen'}
        </p>

        {showChips && (
          <nav aria-label="Kategorien" className="mt-6">
            <ul className="flex flex-wrap gap-2 lg:flex-col lg:gap-0 lg:border-t lg:border-ink-300">
              {[['__all', faqs.length] as [string, number], ...categories].map(([c, n]) => {
                const active = cat === c;
                return (
                  <li key={c || '__none'} className="lg:border-b lg:border-ink-300">
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => setCat(c)}
                      className={`flex min-h-11 w-full items-center justify-between gap-3 border-[1.5px] px-3.5 py-2 text-left text-[0.95rem] font-semibold transition-colors lg:border-0 lg:px-1 ${active ? 'border-ink-950 bg-ink-950 text-ivory-50 lg:bg-transparent lg:text-gold-700' : 'border-ink-300 bg-white hover:border-ink-950 lg:bg-transparent'}`}
                    >
                      <span className={active ? 'lg:underline lg:decoration-gold-500 lg:decoration-2 lg:underline-offset-4' : ''}>{c === '__all' ? labels.allLabel : catLabel(c)}</span>
                      <span className="num-tabular text-xs opacity-70">{n}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}
      </div>

      <div className="min-w-0">
        {visible.length === 0 ? (
          <div className="border border-dashed border-ink-300 bg-white p-8 text-center">
            <p className="font-display text-xl font-bold">{labels.noResultsTitle}</p>
            <p className="mx-auto mt-2 max-w-md text-ink-700">{labels.noResultsText}</p>
            <a href={phoneHref} className="link-arrow mt-5">
              {phone}
            </a>
          </div>
        ) : (
          <div className="space-y-12">
            {grouped.map(([c, list]) => (
              <section key={c || '__none'} aria-label={catLabel(c)}>
                {(showChips || c) && cat === '__all' && grouped.length > 1 && (
                  <h2 className="mb-2 border-b-2 border-ink-950 pb-3 font-display text-xl font-bold">{catLabel(c)}</h2>
                )}
                <div className="divide-y divide-ink-200 border-b border-ink-200">
                  {list.map((f) => (
                    <details key={f.id} className="group" open={query.length > 1 && visible.length <= 3 ? true : undefined}>
                      <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-5 text-left font-display text-lg font-bold leading-snug marker:hidden hover:text-gold-700 [&::-webkit-details-marker]:hidden sm:text-xl">
                        {f.question}
                        <span className="mt-1 shrink-0 text-gold-700">
                          <IconPlus width={22} height={22} className="group-open:hidden" />
                          <IconMinus width={22} height={22} className="hidden group-open:block" />
                        </span>
                      </summary>
                      <RichText text={f.answer} className="prose-ok pb-6 pr-10 text-ink-700" />
                    </details>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
