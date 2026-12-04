import Link from 'next/link';
import { Badge, Card, EmptyState, Flash, PageHeader, Pagination } from '@/components/admin/ui';
import { CalendarView } from '@/components/admin/calendar/CalendarView';
import { db } from '@/lib/db';
import { requireUser } from '@/lib/auth/session';
import { PICKUP_STATUS_LABEL, enumOptions } from '@/lib/labels';
import { allPickups, listPickups } from '@/lib/services/pickups';
import {
  addDays, calendarRange, formatDateTime, formatEuro, formatLiters, parseDayKey, parseView, startOfDay, sumPickups, todayKey,
} from '@/lib/services/pickups-logic';
import type { PickupStatus } from '@/generated/prisma/enums';

type SP = { ansicht?: string; datum?: string; von?: string; bis?: string; status?: string; kunde?: string; q?: string; seite?: string; ok?: string; fehler?: string };

const TONE: Record<string, 'gold' | 'dark' | 'blue' | 'red' | 'neutral'> = { GEPLANT: 'gold', BESTAETIGT: 'dark', ABGESCHLOSSEN: 'neutral', VERSCHOBEN: 'blue', STORNIERT: 'red' };
const STATUS_KEYS = Object.keys(PICKUP_STATUS_LABEL);

export default async function PickupsPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireUser();
  const sp = await searchParams;
  const view = parseView(sp.ansicht);
  const status = STATUS_KEYS.includes(sp.status ?? '') ? (sp.status as PickupStatus) : undefined;
  const customerId = sp.kunde || undefined;
  const q = sp.q?.trim() || undefined;
  const customer = customerId ? await db.customer.findUnique({ where: { id: customerId }, select: { id: true, companyName: true, customerNumber: true } }) : null;

  const filterParams = { status, kunde: customerId, q };
  const exportQs = new URLSearchParams(Object.entries({ ...filterParams, von: sp.von, bis: sp.bis }).filter(([, v]) => v) as [string, string][]).toString();

  const tabs: [string, string, string][] = [
    ['liste', 'Liste', '/admin/abholungen'],
    ['tag', 'Tag', '/admin/abholungen?ansicht=tag'],
    ['woche', 'Woche', '/admin/abholungen?ansicht=woche'],
    ['monat', 'Monat', '/admin/abholungen?ansicht=monat'],
  ];
  const keep = new URLSearchParams(Object.entries(filterParams).filter(([, v]) => v) as [string, string][]).toString();

  let body: React.ReactNode;
  let summary: ReturnType<typeof sumPickups> | null = null;

  if (view) {
    const anchor = parseDayKey(sp.datum) ? sp.datum! : todayKey();
    const range = calendarRange(view, anchor);
    const items = await allPickups({ status, customerId, q, from: range.start, to: range.end });
    summary = sumPickups(items);
    body = <CalendarView range={range} items={items} baseHref="/admin/abholungen" params={filterParams} />;
  } else {
    const from = parseDayKey(sp.von) ? startOfDay(sp.von!) : undefined;
    const to = parseDayKey(sp.bis) ? startOfDay(addDays(sp.bis!, 1)) : undefined;
    const page = Math.max(1, Number(sp.seite) || 1);
    const res = await listPickups({ status, customerId, q, from, to, page });
    summary = { count: res.total, completed: res.totals.completed, estimated: 0, actual: res.totals.actualLiters, amount: res.totals.amount };
    body = (
      <div className="a-card overflow-hidden">
        <form method="get" className="grid gap-3 border-b border-ink-100 p-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_auto]" role="search">
          {customerId && <input type="hidden" name="kunde" value={customerId} />}
          <div>
            <label htmlFor="f-q" className="a-label">Suche</label>
            <input id="f-q" name="q" defaultValue={q} placeholder="Nummer, Kunde, Ort …" className="a-input" />
          </div>
          <div>
            <label htmlFor="f-status" className="a-label">Status</label>
            <select id="f-status" name="status" defaultValue={status ?? ''} className="a-input">
              <option value="">Alle</option>
              {enumOptions(PICKUP_STATUS_LABEL).map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="f-von" className="a-label">Von</label>
            <input id="f-von" type="date" name="von" defaultValue={sp.von} className="a-input" />
          </div>
          <div>
            <label htmlFor="f-bis" className="a-label">Bis</label>
            <input id="f-bis" type="date" name="bis" defaultValue={sp.bis} className="a-input" />
          </div>
          <div className="flex items-end gap-2">
            <button type="submit" className="btn btn-dark btn-sm">Filtern</button>
            <Link href={customerId ? `/admin/abholungen?kunde=${customerId}` : '/admin/abholungen'} className="btn btn-outline btn-sm">Zurücksetzen</Link>
          </div>
        </form>
        {res.items.length === 0 ? (
          <EmptyState
            title="Keine Abholungen gefunden"
            text={q || status || from || to || customerId ? 'Für diese Filter gibt es keine Treffer.' : 'Sobald Sie Abholungen planen, erscheinen sie hier und im Kalender.'}
            action={<Link href="/admin/abholungen/neu" className="btn btn-primary btn-sm">Abholung planen</Link>}
          />
        ) : (
          <>
            <ul className="divide-y divide-ink-100 md:hidden">
              {res.items.map((p) => (
                <li key={p.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <Link href={`/admin/abholungen/${p.id}`} className="row-link num-tabular text-sm">{p.pickupNumber}</Link>
                    <Badge tone={TONE[p.status]}>{PICKUP_STATUS_LABEL[p.status]}</Badge>
                  </div>
                  <p className="mt-1 font-semibold">{p.customer.companyName}</p>
                  <p className="num-tabular text-sm text-ink-700">{formatDateTime(p.scheduledAt)}</p>
                  <p className="mt-1 text-sm text-ink-600">{p.city ?? p.customer.city ?? '–'} · {formatLiters(p.status === 'ABGESCHLOSSEN' ? p.actualLiters : p.estimatedLiters)}{p.totalAmount ? ` · ${formatEuro(p.totalAmount)}` : ''}</p>
                </li>
              ))}
            </ul>
            <div className="hidden overflow-x-auto md:block">
              <table className="a-table">
                <thead>
                  <tr>
                    <th>Nummer</th><th>Termin</th><th>Kunde</th><th>Ort</th><th className="text-right">Menge</th><th className="text-right">Summe</th><th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {res.items.map((p) => (
                    <tr key={p.id}>
                      <td><Link href={`/admin/abholungen/${p.id}`} className="row-link num-tabular">{p.pickupNumber}</Link></td>
                      <td className="num-tabular whitespace-nowrap">{formatDateTime(p.scheduledAt)}</td>
                      <td><Link href={`/admin/kunden/${p.customer.id}`} className="font-semibold hover:underline">{p.customer.companyName}</Link></td>
                      <td>{p.city ?? p.customer.city ?? '–'}</td>
                      <td className="num-tabular text-right whitespace-nowrap">{formatLiters(p.status === 'ABGESCHLOSSEN' ? p.actualLiters : p.estimatedLiters)}{p.status !== 'ABGESCHLOSSEN' && p.estimatedLiters ? <span className="text-ink-400"> (gesch.)</span> : null}</td>
                      <td className="num-tabular text-right whitespace-nowrap">{formatEuro(p.totalAmount)}</td>
                      <td><Badge tone={TONE[p.status]}>{PICKUP_STATUS_LABEL[p.status]}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={res.page} pages={res.pages} baseHref="/admin/abholungen" params={{ ...filterParams, von: sp.von, bis: sp.bis }} />
          </>
        )}
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title="Abholungen"
        description={customer ? undefined : 'Planung, Kalender und Historie der Abholungen bei Ihren Kunden.'}
        actions={
          <>
            <a href={`/api/admin/abholungen/export${exportQs ? `?${exportQs}` : ''}`} className="btn btn-outline btn-sm">CSV-Export</a>
            <Link href={`/admin/abholungen/neu${customerId ? `?kunde=${customerId}` : ''}`} className="btn btn-primary btn-sm">Neue Abholung</Link>
          </>
        }
      />
      <Flash ok={sp.ok} error={sp.fehler} />
      {customer && (
        <p className="mb-4 flex flex-wrap items-center gap-3 text-sm">
          <span>Historie für <Link href={`/admin/kunden/${customer.id}`} className="font-bold underline decoration-gold-500 decoration-2 underline-offset-2">{customer.companyName}</Link> ({customer.customerNumber})</span>
          <Link href="/admin/abholungen" className="a-badge hover:bg-ivory-200">Filter entfernen ✕</Link>
        </p>
      )}

      <nav aria-label="Ansicht" className="mb-4 flex flex-wrap gap-2">
        {tabs.map(([key, label, href]) => {
          const active = (view ?? 'liste') === key;
          return (
            <Link
              key={key}
              href={key === 'liste' ? (keep ? `/admin/abholungen?${keep}` : href) : `${href}${keep ? `&${keep}` : ''}`}
              aria-current={active ? 'page' : undefined}
              className={`btn btn-sm ${active ? 'btn-dark' : 'btn-outline'}`}
            >
              {label}
            </Link>
          );
        })}
      </nav>

      {summary && (
        <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            [view ? 'Termine im Zeitraum' : 'Treffer', String(summary.count)],
            ['Abgeschlossen', String(summary.completed)],
            ['Abgeholte Menge (abgeschlossen)', formatLiters(summary.actual)],
            ['Summe (abgeschlossen)', formatEuro(summary.amount)],
          ].map(([k, v]) => (
            <Card key={k} className="!border-ink-200">
              <p className="text-xs font-bold uppercase tracking-wider text-ink-600">{k}</p>
              <p className="num-tabular mt-1 font-display text-2xl font-bold">{v}</p>
            </Card>
          ))}
        </div>
      )}
      {body}
    </>
  );
}
