import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { EMAIL_TEMPLATE_BY_KEY, type EmailTemplateKey } from '@/lib/email/templates';
import { EMAIL_STATUS_LABEL } from '@/lib/labels';
import { Badge, Card, DefList, Flash, PageHeader } from '@/components/admin/ui';
import { ConfirmButton } from '@/components/admin/ConfirmButton';
import { resendLogAction } from '../../actions';

export default async function EmailLogDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; fehler?: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const log = await db.emailLog.findUnique({ where: { id } });
  if (!log) notFound();
  const name = EMAIL_TEMPLATE_BY_KEY.get(log.template as EmailTemplateKey)?.name ?? 'Individuell / Test';
  const attachments = Array.isArray(log.attachments) ? (log.attachments as { filename?: string }[]).map((a) => a.filename).filter(Boolean).join(', ') : '';
  return (
    <>
      <PageHeader
        title="E-Mail-Details"
        back={{ href: '/admin/email/protokoll', label: 'E-Mail-Protokoll' }}
        actions={
          <ConfirmButton action={resendLogAction} hidden={{ id: log.id }} title="E-Mail erneut senden?" text={`Die Nachricht wird erneut an ${log.toAddress} gesendet.`} confirmLabel="Erneut senden" className="btn btn-primary btn-sm">
            Erneut senden
          </ConfirmButton>
        }
      />
      <Flash ok={sp.ok} error={sp.fehler} />
      <div className="grid gap-6 xl:grid-cols-[22rem_1fr]">
        <Card title="Übersicht" className="self-start">
          <DefList
            rows={[
              ['Status', <Badge key="s" tone={log.status === 'SENT' ? 'gold' : log.status === 'FAILED' ? 'red' : 'neutral'}>{EMAIL_STATUS_LABEL[log.status]}</Badge>],
              ['Vorlage', name],
              ['Empfänger', log.toAddress],
              ['Antwort an', log.replyTo],
              ['Betreff', log.subject],
              ['Erstellt', log.createdAt.toLocaleString('de-DE')],
              ['Gesendet', log.sentAt?.toLocaleString('de-DE') ?? null],
              ['Versuche', String(log.attempts)],
              ['Anhänge', attachments || null],
              ['Fehler', log.error ? <span key="e" className="font-semibold text-danger-600">{log.error}</span> : null],
            ]}
          />
        </Card>
        <div>
          <p className="a-label">Inhalt (so wurde die E-Mail erzeugt)</p>
          <iframe title="E-Mail-Inhalt" sandbox="" srcDoc={log.html.replace('cid:logo@oelkontor', '/brand/logo-email-dark.png')} className="h-[40rem] w-full border border-ink-200 bg-white" />
        </div>
      </div>
    </>
  );
}
