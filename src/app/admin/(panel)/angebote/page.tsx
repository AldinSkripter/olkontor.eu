import Link from 'next/link';
import { Badge, EmptyState, Flash, PageHeader, Pagination } from '@/components/admin/ui';
import { requireUser } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { OFFER_STATUS_LABEL, enumOptions } from '@/lib/labels';
import { listOffers } from '@/lib/services/offers';
import { addDays, formatDate, parseDayKey, startOfDay } from '@/lib/services/pickups-logic';
import { OFFER_TONE } from './tone';
import type { OfferStatus } from '@/generated/prisma/enums';

type SP = { status?: string; kunde?: string; q?: string; von?: string; bis?: string; seite?: string; ok?: string; fehler?: string };


export default async function OffersPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireUser();
  const sp = await searchParams;
  const status = sp.status && (sp.status in OFFER_STATUS_LABEL) ? (sp.status as OfferStatus) : undefined;
  const customerId = sp.kunde || undefined;
  const q = sp.q?.trim() || undefined;
  const from = parseDayKey(sp.von) ? startOfDay(sp.von!) : undefined;
  const to = parseDayKey(sp.bis) ? startOfDay(addDays(sp.bis!, 1)) : undefined;
  const page = Math.max(1, Number(sp.seite) || 1);
  const [res, customer] = await Promise.all([
    listOffers({ status, customerId, q, from, to, page }),
    customerId ? db.customer.findUnique({ where: { id: customerId }, select: { id: true, companyName: true } }) : null,
  ]);
  const filtered = !!(q || status || from || to || customerId);

  return (
    <>
      <PageHeader
        title="Angebote"
        description="Individuelle Angebote erstellen, als PDF prüfen und per E-Mail versenden."
        actions={<Link href={`/admin/angebote/neu${customerId ? `?kunde=${customerId}` : ''}`} className="btn btn-primary btn-sm">Neues Angebot</Link>}
      />
      <Flash ok={sp.ok} error={sp.fehler} />
      {customer && (
        <p className="mb-4 flex flex-wrap items-center gap-3 text-sm">
          <span>Angebote für <Link href={`/admin/kunden/${customer.id}`} className="font-bold underline decoration-gold-500 decoration-2 underline-offset-2">{customer.companyName}</Link></span>
          <Link href="/admin/angebote" className="a-badge hover:bg-ivory-200">Filter entfernen ✕</Link>
        </p>
      )}
      <div className="a-card overflow-hidden">
        <form method="get" role="search" className="grid gap-3 border-b border-ink-100 p-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_auto]">
          {customerId && <input type="hidden" name="kunde" value={customerId} />}
          <div>
            <label htmlFor="f-q" className="a-label">Suche</label>
            <input id="f-q" name="q" defaultValue={q} placeholder="Angebotsnummer, Kunde …" className="a-input" />
          </div>
          <div>
            <label htmlFor="f-status" className="a-label">Status</label>
            <select id="f-status" name="status" defaultValue={status ?? ''} className="a-input">
              <option value="">Alle</option>
              {enumOptions(OFFER_STATUS_LABEL).map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="f-von" className="a-label">Datum von</label>
            <input id="f-von" type="date" name="von" defaultValue={sp.von} className="a-input" />
          </div>
          <div>
            <label htmlFor="f-bis" className="a-label">bis</label>
            <input id="f-bis" type="date" name="bis" defaultValue={sp.bis} className="a-input" />
          </div>
          <div className="flex items-end gap-2">
            <button type="submit" className="btn btn-dark btn-sm">Filtern</button>
            <Link href="/admin/angebote" className="btn btn-outline btn-sm">Zurücksetzen</Link>
          </div>
        </form>
        {res.items.length === 0 ? (
          <EmptyState
            title={filtered ? 'Keine Angebote gefunden' : 'Noch keine Angebote'}
            text={filtered ? 'Für diese Filter gibt es keine Treffer.' : 'Öffnen Sie eine Anfrage oder einen Kunden und erstellen Sie daraus ein Angebot.'}
            action={<Link href="/admin/angebote/neu" className="btn btn-primary btn-sm">Angebot erstellen</Link>}
          />
        ) : (
          <>
            <ul className="divide-y divide-ink-100 md:hidden">
              {res.items.map((o) => (
                <li key={o.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <Link href={`/admin/angebote/${o.id}`} className="row-link num-tabular text-sm">{o.offerNumber}</Link>
                    <Badge tone={OFFER_TONE[o.displayStatus]}>{OFFER_STATUS_LABEL[o.displayStatus]}</Badge>
                  </div>
                  <p className="mt-1 font-semibold">{o.customer.companyName}</p>
                  <p className="num-tabular text-sm text-ink-700">{formatDate(o.offerDate)}{o.validUntil ? ` · gültig bis ${formatDate(o.validUntil)}` : ''}</p>
                </li>
              ))}
            </ul>
            <div className="hidden overflow-x-auto md:block">
              <table className="a-table">
                <thead>
                  <tr><th>Nummer</th><th>Kunde</th><th>Datum</th><th>Gültig bis</th><th>Status</th><th>Versendet</th></tr>
                </thead>
                <tbody>
                  {res.items.map((o) => (
                    <tr key={o.id}>
                      <td><Link href={`/admin/angebote/${o.id}`} className="row-link num-tabular">{o.offerNumber}</Link></td>
                      <td><Link href={`/admin/kunden/${o.customer.id}`} className="font-semibold hover:underline">{o.customer.companyName}</Link></td>
                      <td className="num-tabular whitespace-nowrap">{formatDate(o.offerDate)}</td>
                      <td className="num-tabular whitespace-nowrap">{formatDate(o.validUntil) || '–'}</td>
                      <td><Badge tone={OFFER_TONE[o.displayStatus]}>{OFFER_STATUS_LABEL[o.displayStatus]}</Badge></td>
                      <td className="num-tabular whitespace-nowrap">{formatDate(o.sentAt) || '–'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={res.page} pages={res.pages} baseHref="/admin/angebote" params={{ q, status, kunde: customerId, von: sp.von, bis: sp.bis }} />
          </>
        )}
      </div>
    </>
  );
}
