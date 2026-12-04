'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { UploadZone } from './UploadZone';

export type MediaPreview = { url: string; alt: string };
type Item = { id: string; ref: string; name: string; alt: string; url: string; kind: string };

/**
 * Auswahl eines Bildes aus der Medienbibliothek (inkl. Upload im Dialog).
 * Wert: „m:<id>“ oder leer. Mit `name` wird der Wert als verstecktes Feld mitgesendet.
 */
export function MediaPicker({
  label,
  value,
  preview,
  onChange,
  name,
  help,
}: {
  label: string;
  value: string;
  preview?: MediaPreview;
  onChange?: (ref: string, preview?: MediaPreview) => void;
  name?: string;
  help?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [internal, setInternal] = useState(value);
  const [internalPreview, setInternalPreview] = useState<MediaPreview | undefined>(preview);
  const current = onChange ? value : internal;
  const currentPreview = onChange ? preview : internalPreview;

  const [items, setItems] = useState<Item[]>([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (query: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/media?q=${encodeURIComponent(query)}`, { cache: 'no-store' });
      const data = await res.json();
      setItems(data.items ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    const t = setTimeout(() => d.open && void load(q), 200);
    return () => clearTimeout(t);
  }, [q, load]);

  function pick(ref: string, p?: MediaPreview) {
    if (onChange) onChange(ref, p);
    else {
      setInternal(ref);
      setInternalPreview(p);
    }
    dialog.current?.close();
  }

  const isMedia = current.startsWith('m:');
  return (
    <div>
      <p className="a-label">{label}</p>
      {name && <input type="hidden" name={name} value={current} />}
      <div className="flex flex-wrap items-center gap-4 border border-ink-200 bg-white p-3">
        <div className="grid h-20 w-28 shrink-0 place-items-center overflow-hidden bg-ivory-200 text-xs text-ink-600">
          {currentPreview?.url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={currentPreview.url} alt={currentPreview.alt} className="h-full w-full object-cover" />
          ) : current && !isMedia ? (
            <span className="px-1 text-center break-all">{current}</span>
          ) : (
            'Kein Bild'
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
              dialog.current?.showModal();
              void load(q);
            }}
          >
            {current ? 'Bild ändern' : 'Bild wählen'}
          </button>
          {current && (
            <button type="button" className="btn btn-outline btn-sm" onClick={() => pick('')}>
              Entfernen
            </button>
          )}
        </div>
      </div>
      {help && <p className="mt-1 text-xs text-ink-600">{help}</p>}

      <dialog ref={dialog} className="m-auto h-[min(40rem,92vh)] w-[min(60rem,94vw)] border border-ink-300 bg-white p-0 shadow-pop backdrop:bg-black/50" aria-label="Medienauswahl">
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between gap-3 border-b border-ink-200 px-5 py-3">
            <h2 className="font-display text-lg font-bold">Bild auswählen</h2>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => dialog.current?.close()}>
              Schließen
            </button>
          </div>
          <div className="grid flex-1 gap-5 overflow-y-auto p-5 md:grid-cols-[1fr_16rem]">
            <div>
              <input type="search" className="a-input mb-4" placeholder="Suchen (Dateiname, Alt-Text) …" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Medien durchsuchen" />
              {loading && items.length === 0 && <p className="text-sm text-ink-600">Lädt …</p>}
              {!loading && items.length === 0 && <p className="text-sm text-ink-600">Keine Bilder gefunden. Laden Sie rechts ein Bild hoch.</p>}
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {items.map((it) => (
                  <li key={it.id}>
                    <button
                      type="button"
                      onClick={() => pick(it.ref, { url: it.url, alt: it.alt })}
                      className={`group block w-full border-2 text-left ${current === it.ref ? 'border-gold-500' : 'border-ink-200 hover:border-ink-950'}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={it.url} alt={it.alt || ''} className="aspect-[4/3] w-full object-cover" loading="lazy" />
                      <span className="block truncate px-2 py-1 text-xs font-semibold">{it.name}</span>
                      {!it.alt && <span className="block px-2 pb-1 text-[0.7rem] font-bold text-danger-600">Alt-Text fehlt</span>}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="a-label">Neues Bild hochladen</p>
              <UploadZone
                compact
                accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                onDone={(done) => {
                  void load(q);
                  if (done.length === 1) pick(done[0].ref, { url: done[0].url, alt: '' });
                }}
              />
            </div>
          </div>
        </div>
      </dialog>
    </div>
  );
}
