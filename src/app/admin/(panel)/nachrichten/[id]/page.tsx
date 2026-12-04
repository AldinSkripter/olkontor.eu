import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { getCompany } from '@/lib/settings';
import { AdminForm, ASelect, ATextarea, SubmitButton } from '@/components/admin/AdminForm';
import { Card, DefList, Flash, Notice, PageHeader } from '@/components/admin/ui';
import { ConfirmButton } from '@/components/admin/ConfirmButton';
import { EmailComposer } from '@/components/admin/crm/EmailComposer';
import { MailStatusBadge, MessageStatusBadge } from '@/components/admin/crm/badges';
import { fmtDateTime } from '@/components/admin/crm/format';
import { MESSAGE_STATUS_LABEL, enumOptions } from '@/lib/labels';
import { emailLogsFor, getMessage } from '@/lib/services/crm';
import { deleteMessageAndGo, saveMessageNote, setMessageStatus } from '../actions';

export const metadata: Metadata = { title: 'Nachricht' };

export default async function MessageDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const m = await getMessage(id);
  if (!m) notFound();
  const [logs, company] = await Promise.all([emailLogsFor('message', m.id), getCompany()]);

  // Erster Aufruf einer neuen Nachricht: automatisch als „Gelesen“ markieren
  if (m.status === 'NEU') await db.contactMessage.update({ where: { id: m.id }, data: { status: 'GELESEN' } });

  const reply = {
    key: 'reply',
    name: 'Antwort',
    subject: m.subject ? `Re: ${m.subject}` : `Ihre Nachricht an ${company.name}`,
    body: `Guten Tag ${m.name},\n\nvielen Dank für Ihre Nachricht.\n\n[bitte ergänzen]\n\nMit freundlichen Grüßen\n${company.name}`,
  };

  return (
    <>
      <PageHeader
        back={{ href: '/admin/nachrichten', label: 'Alle Nachrichten' }}
        title={`Nachricht ${m.messageNumber}`}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <MessageStatusBadge status={m.status === 'NEU' ? 'GELESEN' : m.status} /> Eingegangen am {fmtDateTime(m.createdAt)}
          </span>
        }
      />
      <Flash ok={sp.ok} error={sp.fehler} />
      {(m.adminMailStatus === 'FAILED' || m.customerMailStatus === 'FAILED') && (
        <Notice tone="warn">
          Eine E-Mail zu dieser Nachricht konnte nicht versendet werden. Die Nachricht ist gespeichert. Details im{' '}
          <Link href="/admin/email/protokoll" className="font-bold underline">
            E-Mail-Protokoll
          </Link>
          .
        </Notice>
      )}
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <Card title="Nachricht">
            <DefList
              rows={[
                ['Name', <strong key="n">{m.name}</strong>],
                ['E-Mail', <a key="e" href={`mailto:${m.email}`} className="break-all font-semibold underline decoration-gold-500 underline-offset-2">{m.email}</a>],
                ['Telefon', m.phone ? <a key="t" href={`tel:${m.phone.replace(/[^+\d]/g, '')}`} className="font-semibold underline decoration-gold-500 underline-offset-2">{m.phone}</a> : null],
                ['Betreff', m.subject],
                ['Datenschutz bestätigt', fmtDateTime(m.privacyAcceptedAt)],
              ]}
            />
            <div className="mt-5 border-t border-ink-100 pt-4">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-600">Text</p>
              <p className="whitespace-pre-wrap break-words text-[0.95rem] leading-relaxed">{m.message}</p>
            </div>
          </Card>
          <Card title="Antwort per E-Mail">
            <EmailComposer target="message" id={m.id} to={m.email} templates={[reply]} />
          </Card>
        </div>
        <div className="space-y-6">
          <Card title="Status">
            <AdminForm action={setMessageStatus} className="space-y-3">
              <input type="hidden" name="id" value={m.id} />
              <ASelect key={m.status} name="status" label="Bearbeitungsstatus" defaultValue={m.status === 'NEU' ? 'GELESEN' : m.status} options={enumOptions(MESSAGE_STATUS_LABEL)} />
              <SubmitButton>Status speichern</SubmitButton>
            </AdminForm>
          </Card>
          <Card title="Kunde">
            {m.customer ? (
              <p className="text-sm">
                Zugeordnet:{' '}
                <Link href={`/admin/kunden/${m.customer.id}`} className="font-bold underline decoration-gold-500 underline-offset-2">
                  {m.customer.customerNumber} · {m.customer.companyName}
                </Link>
              </p>
            ) : (
              <p className="text-sm text-ink-600">Zu dieser E-Mail-Adresse existiert kein Kundenprofil.</p>
            )}
          </Card>
          <Card title="Interne Notiz">
            <AdminForm action={saveMessageNote} className="space-y-3">
              <input type="hidden" name="id" value={m.id} />
              <ATextarea name="internalNote" label="Notiz (nur intern sichtbar)" defaultValue={m.internalNote} rows={4} />
              <SubmitButton>Notiz speichern</SubmitButton>
            </AdminForm>
          </Card>
          <Card title="E-Mail-Versand">
            <ul className="mb-3 space-y-1 text-sm">
              <li className="flex items-center justify-between gap-2">
                Benachrichtigung an Administrator <MailStatusBadge status={m.adminMailStatus} />
              </li>
              <li className="flex items-center justify-between gap-2">
                Eingangsbestätigung an Absender <MailStatusBadge status={m.customerMailStatus} />
              </li>
            </ul>
            {logs.length > 0 && (
              <ul className="divide-y divide-ink-100 border-t border-ink-100 text-xs">
                {logs.map((l) => (
                  <li key={l.id} className="py-2">
                    <span className="font-semibold">{l.subject}</span>
                    <span className="block text-ink-600">an {l.toAddress} · {fmtDateTime(l.createdAt)}</span>
                    {l.error && <span className="block text-danger-600">{l.error}</span>}
                  </li>
                ))}
              </ul>
            )}
          </Card>
          {user.role === 'ADMIN' && (
            <Card title="Löschen">
              <p className="mb-3 text-sm text-ink-600">Löscht die Nachricht endgültig. Nur für Administratoren.</p>
              <ConfirmButton
                action={deleteMessageAndGo}
                hidden={{ id: m.id }}
                title="Nachricht endgültig löschen?"
                text={`Die Nachricht ${m.messageNumber} wird unwiderruflich gelöscht.`}
                confirmLabel="Endgültig löschen"
                className="btn btn-outline btn-sm !border-danger-600 !text-danger-600"
                danger
              >
                Nachricht löschen
              </ConfirmButton>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
