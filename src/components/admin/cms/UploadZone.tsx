'use client';

import { useRef, useState } from 'react';
import { IconCheck, IconAlert } from '@/components/ui/icons';
import { Spinner } from '@/components/ui/form';

type Result = { name: string; status: 'wait' | 'busy' | 'ok' | 'error'; message?: string; ref?: string; url?: string };

export const UPLOAD_NOTICE =
  'Bitte nur Bilder hochladen, für die Sie die Nutzungsrechte besitzen. Stock- oder generierte Bilder dürfen nicht als echte Fotos Ihres Betriebs, Ihrer Mitarbeitenden oder Ihrer Fahrzeuge ausgegeben werden.';

/** Drag&Drop + Dateiauswahl; lädt mehrere Dateien nacheinander hoch (je Anfrage eine Datei). */
export function UploadZone({
  onDone,
  accept = 'image/jpeg,image/png,image/webp,image/avif,image/gif,application/pdf',
  compact,
}: {
  onDone?: (uploaded: { ref: string; url: string; name: string }[]) => void;
  accept?: string;
  compact?: boolean;
}) {
  const [results, setResults] = useState<Result[]>([]);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  async function upload(files: File[]) {
    if (!files.length || busy) return;
    setBusy(true);
    const list: Result[] = files.map((f) => ({ name: f.name, status: 'wait' }));
    setResults([...list]);
    const done: { ref: string; url: string; name: string }[] = [];
    for (let i = 0; i < files.length; i++) {
      list[i] = { ...list[i], status: 'busy' };
      setResults([...list]);
      try {
        const fd = new FormData();
        fd.set('file', files[i]);
        const res = await fetch('/api/admin/media', { method: 'POST', body: fd });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok) {
          list[i] = { ...list[i], status: 'ok', ref: data.ref, url: data.url };
          done.push({ ref: data.ref, url: data.url, name: data.name });
        } else {
          list[i] = { ...list[i], status: 'error', message: data.error ?? `Fehler ${res.status}` };
        }
      } catch {
        list[i] = { ...list[i], status: 'error', message: 'Keine Verbindung zum Server.' };
      }
      setResults([...list]);
    }
    setBusy(false);
    if (input.current) input.current.value = '';
    onDone?.(done);
  }

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          void upload(Array.from(e.dataTransfer.files));
        }}
        className={`flex flex-col items-center justify-center border-2 border-dashed px-4 text-center transition-colors ${compact ? 'py-5' : 'py-9'} ${over ? 'border-gold-500 bg-gold-50' : 'border-ink-300 bg-ivory-50'}`}
      >
        <p className="text-sm font-semibold">Dateien hierher ziehen oder</p>
        <button type="button" className="btn btn-outline btn-sm mt-3" onClick={() => input.current?.click()} disabled={busy}>
          {busy ? (
            <>
              <Spinner /> Wird hochgeladen …
            </>
          ) : (
            'Dateien auswählen'
          )}
        </button>
        <input
          ref={input}
          type="file"
          multiple
          accept={accept}
          className="sr-only"
          aria-label="Dateien für den Upload auswählen"
          onChange={(e) => void upload(Array.from(e.target.files ?? []))}
        />
        <p className="mt-3 max-w-xl text-xs text-ink-600">JPEG, PNG, WebP, AVIF, GIF{accept.includes('pdf') ? ', PDF' : ''} · max. 9 MB je Datei · Bilder werden automatisch verkleinert und optimiert.</p>
      </div>
      <p className="mt-2 text-xs text-ink-600">{UPLOAD_NOTICE}</p>
      {results.length > 0 && (
        <ul className="mt-3 space-y-1.5 text-sm" aria-live="polite">
          {results.map((r, i) => (
            <li key={i} className="flex items-start gap-2">
              {r.status === 'ok' && <IconCheck width={18} height={18} className="mt-0.5 shrink-0 text-gold-700" />}
              {r.status === 'error' && <IconAlert width={18} height={18} className="mt-0.5 shrink-0 text-danger-600" />}
              {(r.status === 'busy' || r.status === 'wait') && <Spinner className="mt-0.5 shrink-0" />}
              <span className={r.status === 'error' ? 'font-semibold text-danger-600' : ''}>
                {r.name}
                {r.message ? ` – ${r.message}` : r.status === 'ok' ? ' – hochgeladen' : ''}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
