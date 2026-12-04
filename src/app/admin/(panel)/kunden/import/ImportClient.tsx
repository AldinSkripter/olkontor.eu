'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import { importCommitAction, importPreviewAction, type ImportPreview } from '../actions';
import { initialState, type ActionState } from '@/lib/admin/form';
import { SubmitButton } from '@/components/admin/AdminForm';
import { BUSINESS_TYPE_LABEL, CUSTOMER_STATUS_LABEL } from '@/lib/labels';
import { IconAlert, IconCheck } from '@/components/ui/icons';

export function ImportClient() {
  const [previewState, previewAction] = useActionState(importPreviewAction, initialState);
  const [commitState, commitAction] = useActionState(importCommitAction, initialState);
  const [fileName, setFileName] = useState('');
  const preview = (previewState.data?.preview ?? null) as ImportPreview | null;

  if (commitState.ok) {
    return (
      <div role="status" className="space-y-4">
        <p className="flex gap-3 border-l-4 border-gold-500 bg-gold-50 p-3 text-sm font-semibold">
          <IconCheck width={20} height={20} className="mt-0.5 shrink-0 text-gold-700" /> {commitState.message}
        </p>
        <Link href="/admin/kunden" className="btn btn-primary btn-sm">
          Zur Kundenliste
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <form action={previewAction} className="space-y-3">
        <Msg state={previewState} hideOk />
        <div>
          <label htmlFor="csv-file" className="a-label">
            CSV-Datei
          </label>
          <input
            id="csv-file"
            type="file"
            name="file"
            accept=".csv,.txt,text/csv"
            required
            onChange={(e) => setFileName(e.target.files?.[0]?.name ?? '')}
            className="a-input !p-2 file:mr-3 file:rounded-sm file:border-0 file:bg-ink-950 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-ivory-50"
          />
        </div>
        <SubmitButton className="btn btn-dark btn-sm" pendingLabel="Datei wird geprüft …">
          {preview ? 'Erneut prüfen' : 'Datei prüfen'}
        </SubmitButton>
      </form>

      {preview && (
        <section aria-label="Vorschau" className="space-y-5 border-t border-ink-200 pt-6">
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Zeilen in Datei" value={preview.total} />
            <Stat label="Importierbar" value={preview.rows.length} tone="good" />
            <Stat label="Duplikate" value={preview.duplicates.length} tone={preview.duplicates.length ? 'warn' : undefined} />
            <Stat label="Fehlerhaft" value={preview.errors.length} tone={preview.errors.length ? 'bad' : undefined} />
          </dl>
          {fileName && <p className="text-xs text-ink-600">Datei: {fileName}</p>}
          {preview.unknownColumns.length > 0 && (
            <p className="text-sm text-ink-700">
              Nicht erkannte Spalten (werden ignoriert): <strong>{preview.unknownColumns.join(', ')}</strong>
            </p>
          )}

          {preview.errors.length > 0 && (
            <div>
              <h3 className="mb-2 font-display text-base font-bold text-danger-600">Fehlerbericht ({preview.errors.length})</h3>
              <ul className="max-h-60 divide-y divide-ink-100 overflow-y-auto border border-ink-200 text-sm">
                {preview.errors.map((e) => (
                  <li key={e.line} className="px-3 py-2">
                    <span className="num-tabular font-bold">Zeile {e.line}:</span> {e.message}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {preview.duplicates.length > 0 && (
            <div>
              <h3 className="mb-2 font-display text-base font-bold">Duplikate – werden übersprungen ({preview.duplicates.length})</h3>
              <ul className="max-h-48 divide-y divide-ink-100 overflow-y-auto border border-ink-200 text-sm">
                {preview.duplicates.map((d) => (
                  <li key={d.line} className="px-3 py-2">
                    <span className="num-tabular font-bold">Zeile {d.line}:</span> {d.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {preview.rows.length > 0 ? (
            <>
              <div>
                <h3 className="mb-2 font-display text-base font-bold">Vorschau der ersten {Math.min(10, preview.rows.length)} Zeilen</h3>
                <div className="overflow-x-auto border border-ink-200">
                  <table className="a-table">
                    <thead>
                      <tr>
                        <th>Zeile</th>
                        <th>Firma</th>
                        <th>Betriebsart</th>
                        <th>E-Mail</th>
                        <th>Ort</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {preview.rows.slice(0, 10).map((r) => {
                        const d = r.data as Record<string, string>;
                        return (
                          <tr key={r.line}>
                            <td className="num-tabular">{r.line}</td>
                            <td className="font-semibold">{d.companyName}</td>
                            <td>{BUSINESS_TYPE_LABEL[d.businessType as keyof typeof BUSINESS_TYPE_LABEL]}</td>
                            <td className="break-all">{d.email ?? '–'}</td>
                            <td>{[d.postalCode, d.city].filter(Boolean).join(' ') || '–'}</td>
                            <td>{CUSTOMER_STATUS_LABEL[d.status as keyof typeof CUSTOMER_STATUS_LABEL]}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
              <form action={commitAction} className="space-y-3">
                <Msg state={commitState} />
                <input type="hidden" name="payload" value={JSON.stringify(preview.rows)} />
                <SubmitButton pendingLabel="Import läuft …">{preview.rows.length} Kunden jetzt importieren</SubmitButton>
              </form>
            </>
          ) : (
            <p className="text-sm font-semibold text-ink-700">Es gibt keine importierbaren Zeilen.</p>
          )}
        </section>
      )}
    </div>
  );
}

function Msg({ state, hideOk }: { state: ActionState; hideOk?: boolean }) {
  if (state.error)
    return (
      <p role="alert" className="flex gap-3 border-l-4 border-danger-600 bg-danger-100 p-3 text-sm font-semibold text-danger-600">
        <IconAlert width={20} height={20} className="mt-0.5 shrink-0" /> {state.error}
      </p>
    );
  if (state.ok && state.message && !hideOk) return <p role="status" className="text-sm font-semibold">{state.message}</p>;
  return null;
}

function Stat({ label, value, tone }: { label: string; value: number; tone?: 'good' | 'warn' | 'bad' }) {
  const color = tone === 'good' ? 'text-ink-950' : tone === 'warn' ? 'text-gold-700' : tone === 'bad' ? 'text-danger-600' : 'text-ink-700';
  return (
    <div className="border border-ink-200 p-3">
      <dt className="text-xs font-bold uppercase tracking-wider text-ink-600">{label}</dt>
      <dd className={`num-tabular mt-1 font-display text-2xl font-bold ${color}`}>{value}</dd>
    </div>
  );
}
