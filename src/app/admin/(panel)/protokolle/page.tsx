import Link from 'next/link';
import { requireAdmin } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { redactMeta, maskIp } from '@/lib/services/security';
import { Card, EmptyState, PageHeader, Pagination } from '@/components/admin/ui';

export const metadata = { title: 'Protokolle' };

const PAGE_SIZE = 30;

type SP = { typ?: string; aktion?: string; benutzer?: string; von?: string; bis?: string; seite?: string };

function parseDate(v?: string, endOfDay = false) {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return undefined;
  const d = new Date(`${v}T${endOfDay ? '23:59:59.999' : '00:00:00'}`);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

export default async function LogsPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireAdmin();
  const sp = await searchParams;
  const typ = sp.typ === 'fehler' ? 'fehler' : 'audit';
  const page = Math.max(1, Number(sp.seite) || 1);
  const from = parseDate(sp.von);
  const to = parseDate(sp.bis, true);
  const range = from || to ? { createdAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {};
  const aktion = sp.aktion?.trim().slice(0, 60) || undefined;
  const benutzer = sp.benutzer?.trim().slice(0, 100) || undefined;

  const tabHref = (t: string) => `/admin/protokolle?typ=${t}`;
  const exportQuery = new URLSearchParams({ typ, ...(aktion ? { aktion } : {}), ...(benutzer ? { benutzer } : {}), ...(sp.von ? { von: sp.von } : {}), ...(sp.bis ? { bis: sp.bis } : {}) }).toString();

  let content;
  if (typ === 'audit') {
    const where = { ...range, ...(aktion ? { action: { startsWith: aktion } } : {}), ...(benutzer ? { userEmail: { contains: benutzer, mode: 'insensitive' as const } } : {}) };
    const [total, rows, actions] = await Promise.all([
      db.auditLog.count({ where }),
      db.auditLog.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
      db.auditLog.groupBy({ by: ['action'], orderBy: { action: 'asc' } }),
    ]);
    content = (
      <>
        <form className="grid gap-3 border-b border-ink-100 p-4 md:grid-cols-[1fr_1fr_10rem_10rem_auto]" role="search">
          <input type="hidden" name="typ" value="audit" />
          <div><label htmlFor="aktion" className="a-label">Aktion</label>
            <input id="aktion" name="aktion" list="actions" defaultValue={aktion} className="a-input" placeholder="z. B. login, settings" />
            <datalist id="actions">{actions.map((a) => <option key={a.action} value={a.action} />)}</datalist></div>
          <div><label htmlFor="benutzer" className="a-label">Benutzer</label><input id="benutzer" name="benutzer" defaultValue={benutzer} className="a-input" placeholder="E-Mail enthält …" /></div>
          <div><label htmlFor="von" className="a-label">Von</label><input id="von" type="date" name="von" defaultValue={sp.von} className="a-input" /></div>
          <div><label htmlFor="bis" className="a-label">Bis</label><input id="bis" type="date" name="bis" defaultValue={sp.bis} className="a-input" /></div>
          <div className="flex items-end"><button className="btn btn-dark btn-sm" type="submit">Filtern</button></div>
        </form>
        {rows.length === 0 ? <EmptyState title="Keine Einträge" text="Für diese Filter gibt es keine Audit-Einträge." /> : (
          <div className="overflow-x-auto"><table className="a-table"><thead><tr><th>Zeitpunkt</th><th>Aktion</th><th>Benutzer</th><th>Objekt</th><th>IP</th><th>Details</th></tr></thead><tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap num-tabular">{r.createdAt.toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'medium' })}</td>
                <td><code className="text-xs">{r.action}</code></td>
                <td className="break-all">{r.userEmail ?? '–'}</td>
                <td className="text-xs">{r.entityType ? `${r.entityType}${r.entityId ? ` · ${r.entityId.slice(0, 10)}` : ''}` : '–'}</td>
                <td className="num-tabular text-xs">{maskIp(r.ip)}</td>
                <td className="max-w-xs break-words font-mono text-xs text-ink-600">{r.meta ? JSON.stringify(redactMeta(r.meta)) : ''}</td>
              </tr>
            ))}
          </tbody></table></div>
        )}
        <Pagination page={page} pages={Math.max(1, Math.ceil(total / PAGE_SIZE))} baseHref="/admin/protokolle" params={{ typ, aktion, benutzer, von: sp.von, bis: sp.bis }} />
      </>
    );
  } else {
    const where = { ...range, ...(aktion ? { scope: { contains: aktion, mode: 'insensitive' as const } } : {}) };
    const [total, rows] = await Promise.all([
      db.errorLog.count({ where }),
      db.errorLog.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    ]);
    content = (
      <>
        <form className="grid gap-3 border-b border-ink-100 p-4 md:grid-cols-[1fr_10rem_10rem_auto]" role="search">
          <input type="hidden" name="typ" value="fehler" />
          <div><label htmlFor="aktion" className="a-label">Bereich</label><input id="aktion" name="aktion" defaultValue={aktion} className="a-input" placeholder="z. B. email, api" /></div>
          <div><label htmlFor="von" className="a-label">Von</label><input id="von" type="date" name="von" defaultValue={sp.von} className="a-input" /></div>
          <div><label htmlFor="bis" className="a-label">Bis</label><input id="bis" type="date" name="bis" defaultValue={sp.bis} className="a-input" /></div>
          <div className="flex items-end"><button className="btn btn-dark btn-sm" type="submit">Filtern</button></div>
        </form>
        {rows.length === 0 ? <EmptyState title="Keine Fehler protokolliert" text="Sehr gut – im gewählten Zeitraum ist nichts aufgetreten." /> : (
          <ul className="divide-y divide-ink-100">
            {rows.map((r) => (
              <li key={r.id} className="p-4">
                <details>
                  <summary className="cursor-pointer list-none">
                    <span className="num-tabular text-xs text-ink-600">{r.createdAt.toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'medium' })}</span>{' '}
                    <code className="rounded-sm bg-ivory-200 px-1.5 py-0.5 text-xs">{r.scope}</code>{' '}
                    <span className="font-semibold">{r.message.slice(0, 160)}</span>
                  </summary>
                  <div className="mt-3 space-y-2 text-sm">
                    <p className="break-words">{r.message}</p>
                    {r.stack && <pre className="max-h-64 overflow-auto bg-ink-950 p-3 text-xs text-ivory-100">{r.stack}</pre>}
                    {r.meta != null && <pre className="overflow-auto bg-ivory-200 p-3 text-xs">{JSON.stringify(redactMeta(r.meta), null, 2)}</pre>}
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
        <Pagination page={page} pages={Math.max(1, Math.ceil(total / PAGE_SIZE))} baseHref="/admin/protokolle" params={{ typ, aktion, von: sp.von, bis: sp.bis }} />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Protokolle"
        description="Audit-Log (wer hat wann was geändert) und technisches Fehlerprotokoll. Geheime Werte werden nie angezeigt."
        actions={<a className="btn btn-outline btn-sm" href={`/admin/protokolle/export?${exportQuery}`}>CSV exportieren</a>}
      />
      <nav aria-label="Protokollart" className="mb-4 flex gap-2">
        {([['audit', 'Audit-Log'], ['fehler', 'Fehlerprotokoll']] as const).map(([t, l]) => (
          <Link key={t} href={tabHref(t)} aria-current={typ === t ? 'page' : undefined} className={`rounded-sm border px-3.5 py-2 text-sm font-bold ${typ === t ? 'border-ink-950 bg-ink-950 text-ivory-50' : 'border-ink-300 bg-white hover:border-ink-950'}`}>{l}</Link>
        ))}
      </nav>
      <Card pad={false}>{content}</Card>
    </>
  );
}
