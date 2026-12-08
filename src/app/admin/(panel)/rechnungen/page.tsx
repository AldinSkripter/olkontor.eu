import Link from 'next/link';
import { requireAdmin } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { euro } from '@/lib/trade';
import { Badge, EmptyState, PageHeader, Pagination } from '@/components/admin/ui';
import type { Prisma } from '@/generated/prisma/client';
import { EMAIL_STATUS_LABEL } from '@/lib/labels';

export const metadata = { title: 'Rechnungen' };

export default async function InvoiceListPage({ searchParams }: { searchParams: Promise<{ seite?: string; q?: string }> }) {
  await requireAdmin();
  const { seite, q } = await searchParams;
  const query = typeof q === 'string' ? q.trim().slice(0, 120) : '';
  const where: Prisma.InvoiceWhereInput = query ? { OR: [
    { number: { contains: query, mode: 'insensitive' } },
    { recipientName: { contains: query, mode: 'insensitive' } },
    { recipientEmail: { contains: query, mode: 'insensitive' } },
  ] } : {};
  const size = 25;
  const count = await db.invoice.count({ where });
  const pages = Math.max(1, Math.ceil(count / size));
  const page = Math.max(1, Math.min(pages, Number.parseInt(seite ?? '', 10) || 1));
  const invoices = await db.invoice.findMany({
    where,
    select: { id: true, number: true, recipientName: true, issuedOn: true, totalCents: true },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: size,
    skip: (page - 1) * size,
  });
  const delivery = await db.emailLog.findMany({
    where: { relatedType: 'invoice', relatedId: { in: invoices.map((row) => row.id) } },
    orderBy: [{ relatedId: 'asc' }, { createdAt: 'desc' }, { id: 'desc' }],
    distinct: ['relatedId'],
    select: { relatedId: true, status: true },
  });
  const statusByInvoice = new Map(delivery.map((row) => [row.relatedId, row.status]));
  return (
    <>
      <PageHeader title="Rechnungen" actions={<Link href="/admin/rechnungen/neu" className="btn btn-primary btn-sm">Rechnung erstellen</Link>} />
      <form method="get" className="a-card mb-5 flex flex-wrap items-end gap-3 p-4">
        <label className="min-w-0 flex-1">
          <span className="a-label">Rechnungen suchen</span>
          <input name="q" type="search" defaultValue={query} maxLength={120} className="a-input" placeholder="Rechnungsnummer, Empfänger oder E-Mail" />
        </label>
        <button className="btn btn-outline btn-sm">Suchen</button>
        {query && <Link className="btn btn-outline btn-sm" href="/admin/rechnungen">Zurücksetzen</Link>}
      </form>
      <div className="a-card overflow-hidden">
        {invoices.length ? (
          <div className="overflow-x-auto">
            <table className="a-table">
              <thead><tr><th>Rechnungsnummer</th><th>Empfänger</th><th>Datum</th><th>Betrag</th><th>Letzter Versand</th></tr></thead>
              <tbody>{invoices.map((row) => {
                const status = statusByInvoice.get(row.id);
                return (
                  <tr key={row.id}>
                    <td><Link className="row-link whitespace-nowrap" href={`/admin/rechnungen/${row.id}`}>{row.number}</Link></td>
                    <td>{row.recipientName}</td>
                    <td>{row.issuedOn.split('-').reverse().join('.')}</td>
                    <td className="whitespace-nowrap">{euro(row.totalCents)}</td>
                    <td><Badge tone={status === 'SENT' ? 'gold' : status === 'FAILED' ? 'red' : 'neutral'}>{status ? EMAIL_STATUS_LABEL[status] : 'Kein Versand'}</Badge></td>
                  </tr>
                );
              })}</tbody>
            </table>
          </div>
        ) : <EmptyState title={query ? "Keine passenden Rechnungen" : "Noch keine Rechnungen"} />}
        <Pagination page={page} pages={pages} baseHref="/admin/rechnungen" params={{ q: query }} />
      </div>
    </>
  );
}
