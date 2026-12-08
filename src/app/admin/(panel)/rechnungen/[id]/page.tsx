import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/auth/session';
import { getCompany, isSmtpConfigured } from '@/lib/settings';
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
  const [invoice, deliveries, smtpConfigured, company] = await Promise.all([
    db.invoice.findUnique({ where: { id }, omit: { pdf: true, sendingAt: true } }),
    db.emailLog.findMany({
      where: { relatedType: 'invoice', relatedId: id },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: 20,
      select: { id: true, status: true, toAddress: true, sentAt: true, createdAt: true },
    }),
    isSmtpConfigured(),
    getCompany(),
  ]);
  if (!invoice) notFound();
  const pdf = `/api/admin/rechnungen/${id}/pdf`;
  const date = (key: string) => key.split('-').reverse().join('.');
  const payment = invoice.dueOn ? `Fällig am ${date(invoice.dueOn)}` : 'Bereits bezahlt';
  const subject = `Ihre Rechnung ${invoice.number} von ${company.name}`;
  const message = [
    `Guten Tag ${invoice.recipientName},`, '',
    `vielen Dank für Ihr Vertrauen. Ihre Rechnung ${invoice.number} finden Sie als PDF im Anhang.`, '',
    `Rechnungsbetrag: ${euro(invoice.totalCents)}`, payment, '',
    'Mit freundlichen Grüßen', `Ihr Team von ${company.name}`,
  ].join('\r\n');
  const recipient = encodeURIComponent(invoice.recipientEmail ?? '').replace('%40', '@');
  const mailto = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;

  return (
    <>
      <PageHeader title={`Rechnung ${invoice.number}`} back={{ href: '/admin/rechnungen', label: 'Rechnungen' }} actions={
        <>
          <a href={pdf} target="_blank" rel="noopener" className="btn btn-outline btn-sm">PDF öffnen</a>
          <a href={pdf + '?download=1'} className="btn btn-primary btn-sm">PDF herunterladen</a>
        </>
      } />
      <Flash ok={versand === 'gesendet' ? 'Rechnung ausgestellt und per E-Mail versendet.' : versand === 'ausgestellt' ? 'Rechnung wurde ausgestellt. Das PDF steht zum Download bereit.' : undefined}
        error={versand === 'fehlgeschlagen' ? 'Rechnung gespeichert. Der E-Mail-Versand ist fehlgeschlagen. Sie können das PDF herunterladen und bei Bedarf erneut versenden.' : undefined} />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Rechnungsdaten">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-l-4 border-gold-500 bg-ivory-100 p-4">
            <div>
              <p className="text-sm text-ink-600">Rechnungsbetrag</p>
              <p className="num-tabular text-2xl font-bold">{euro(invoice.totalCents)}</p>
            </div>
            <Badge tone={invoice.dueOn ? 'neutral' : 'gold'}>{payment}</Badge>
          </div>
          <DefList rows={[
            ['Empfänger', invoice.recipientName],
            ['E-Mail-Adresse', invoice.recipientEmail],
            ['Rechnungsdatum', date(invoice.issuedOn)],
          ]} />
        </Card>
        <Card title="Rechnung versenden">
          {smtpConfigured && (
            <AdminForm action={sendInvoiceAction}>
              <input type="hidden" name="id" value={id} />
              <AInput type="email" name="to" label="Empfängeradresse" required defaultValue={invoice.recipientEmail} />
              <SubmitButton pendingLabel="Wird versendet …">PDF direkt senden</SubmitButton>
            </AdminForm>
          )}
          <div className={smtpConfigured ? 'mt-5 border-t border-ink-200 pt-4' : 'space-y-3'}>
            <p className="mb-3 text-sm text-ink-700">Laden Sie das PDF herunter und fügen Sie es Ihrer Nachricht als Anhang hinzu.</p>
            <a href={mailto} className="btn btn-outline btn-sm">E-Mail-Entwurf öffnen</a>
            {!smtpConfigured && <p className="text-xs text-ink-600">
              Für den Direktversand richten Sie den Mailserver unter <Link href="/admin/einstellungen?gruppe=smtp" className="font-bold underline">Einstellungen → E-Mail</Link> ein.
            </p>}
          </div>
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
