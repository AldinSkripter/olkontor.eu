import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { EMAIL_STATUS_LABEL } from '@/lib/labels';
import { euro } from '@/lib/trade';
import { AInput, AdminForm, SubmitButton } from '@/components/admin/AdminForm';
import { Badge, Card, DefList, Flash, PageHeader } from '@/components/admin/ui';
import { sendInvoiceAction } from '../actions';

export const metadata = { title: 'Rechnung' };

export default async function InvoicePage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ versand?: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const { versand } = await searchParams;
  const [invoice, deliveries] = await Promise.all([
    db.invoice.findUnique({ where: { id }, omit: { pdf: true, sendingAt: true } }),
    db.emailLog.findMany({
      where: { relatedType: 'invoice', relatedId: id },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: 20,
      select: { id: true, status: true, toAddress: true, sentAt: true, createdAt: true },
    }),
  ]);
  if (!invoice) notFound();
  const pdf = `/api/admin/rechnungen/${id}/pdf`;
  return (
    <>
      <PageHeader title={`Rechnung ${invoice.number}`} back={{ href: '/admin/rechnungen', label: 'Rechnungen' }} actions={
        <>
          <a href={pdf} target="_blank" rel="noopener" className="btn btn-outline btn-sm">PDF öffnen</a>
          <a href={pdf + '?download=1'} className="btn btn-primary btn-sm">PDF herunterladen</a>
        </>
      } />
      <Flash ok={versand === 'gesendet' ? 'Rechnung ausgestellt und per E-Mail versendet.' : undefined}
        error={versand === 'fehlgeschlagen' ? 'Rechnung gespeichert. Der E-Mail-Versand ist fehlgeschlagen. Sie können ihn unten wiederholen.' : undefined} />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Rechnungsdaten">
          <DefList rows={[
            ['Empfänger', invoice.recipientName],
            ['Rechnungsdatum', invoice.issuedOn.split('-').reverse().join('.')],
            ['Zahlungsstatus bei Ausstellung', invoice.dueOn ? `Fällig am ${invoice.dueOn.split('-').reverse().join('.')}` : 'Bereits bezahlt'],
            ['Betrag', euro(invoice.totalCents)],
          ]} />
        </Card>
        <Card title="PDF per E-Mail senden">
          <AdminForm action={sendInvoiceAction}>
            <input type="hidden" name="id" value={id} />
            <AInput type="email" name="to" label="Empfängeradresse" required defaultValue={invoice.recipientEmail} />
            <SubmitButton pendingLabel="Wird versendet …">PDF senden</SubmitButton>
          </AdminForm>
        </Card>
      </div>
      {deliveries.length > 0 && (
        <Card title="Versandverlauf" className="mt-5" pad={false}>
          <div className="overflow-x-auto">
            <table className="a-table">
              <thead><tr><th>Zeitpunkt</th><th>Empfänger</th><th>Status</th></tr></thead>
              <tbody>{deliveries.map((log) => (
                <tr key={log.id}>
                  <td>{(log.sentAt ?? log.createdAt).toLocaleString('de-DE', { timeZone: 'Europe/Berlin' })}</td>
                  <td><Link className="row-link" href={`/admin/email/protokoll/${log.id}`}>{log.toAddress}</Link></td>
                  <td><Badge tone={log.status === 'FAILED' ? 'red' : log.status === 'SENT' ? 'gold' : 'neutral'}>{EMAIL_STATUS_LABEL[log.status]}</Badge></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </Card>
      )}
    </>
  );
}
