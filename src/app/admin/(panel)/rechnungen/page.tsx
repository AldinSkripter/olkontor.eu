import Link from 'next/link';
import { requireAdmin } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { euro } from '@/lib/trade';
import { Badge, EmptyState, PageHeader, Pagination } from '@/components/admin/ui';
import { EMAIL_STATUS_LABEL } from '@/lib/labels';

export const metadata = { title: 'Rechnungen' };

export default async function InvoiceListPage({ searchParams }: { searchParams: Promise<{ seite?: string }> }) {
  await requireAdmin();
  const { seite } = await searchParams;
  const size = 25;
  const count = await db.invoice.count();
  const pages = Math.max(1, Math.ceil(count / size));
  const page = Math.max(1, Math.min(pages, Number.parseInt(seite ?? '', 10) || 1));
  const invoices = await db.invoice.findMany({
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
        ) : <EmptyState title="Noch keine Rechnungen" />}
        <Pagination page={page} pages={pages} baseHref="/admin/rechnungen" />
      </div>
    </>
  );
}
