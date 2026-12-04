import Link from 'next/link';
import { requireAdmin } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { EMAIL_TEMPLATES } from '@/lib/email/templates';
import { EMAIL_STATUS_LABEL } from '@/lib/labels';
import { Badge, Card, EmptyState, Notice, PageHeader, Pagination } from '@/components/admin/ui';
import type { EmailStatus } from '@/generated/prisma/enums';

export const metadata = { title: 'E-Mail-Protokoll' };

const PAGE_SIZE = 25;
const STATUS_TONE = { SENT: 'gold', FAILED: 'red', PENDING: 'neutral' } as const;

export default async function EmailLogPage({ searchParams }: { searchParams: Promise<{ status?: string; vorlage?: string; q?: string; seite?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const status = (['SENT', 'FAILED', 'PENDING'] as const).find((s) => s === sp.status);
  const template = sp.vorlage && sp.vorlage.length < 40 ? sp.vorlage : undefined;
  const q = sp.q?.trim().slice(0, 100) || undefined;
  const page = Math.max(1, Number(sp.seite) || 1);
  const where = {
    ...(status ? { status: status as EmailStatus } : {}),
    ...(template ? { template } : {}),
    ...(q ? { toAddress: { contains: q, mode: 'insensitive' as const } } : {}),
  };
  const [total, rows, failedTotal] = await Promise.all([
    db.emailLog.count({ where }),
    db.emailLog.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, select: { id: true, template: true, toAddress: true, subject: true, status: true, error: true, attempts: true, createdAt: true } }),
    db.emailLog.count({ where: { status: 'FAILED' } }),
  ]);
  const names = new Map<string, string>(EMAIL_TEMPLATES.map((t) => [t.key, t.name]));
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <>
      <PageHeader title="E-Mail-Protokoll" description="Alle versendeten und fehlgeschlagenen E-Mails. Fehlgeschlagene können erneut gesendet werden." back={{ href: '/admin/email', label: 'E-Mail-Vorlagen' }} />
      <Notice>
        Schlägt ein Versand fehl, bleibt die Anfrage bzw. Nachricht des Kunden <strong>trotzdem gespeichert</strong>. Nach Behebung der Ursache (z. B. SMTP-Daten) können Sie den Versand hier wiederholen.
        {failedTotal > 0 && <> Aktuell fehlgeschlagen: <strong>{failedTotal}</strong>.</>}
      </Notice>
      <Card pad={false}>
        <form className="grid gap-3 border-b border-ink-100 p-4 md:grid-cols-[1fr_12rem_14rem_auto]" role="search">
          <div>
            <label htmlFor="q" className="a-label">Empfänger</label>
            <input id="q" name="q" defaultValue={q} className="a-input" placeholder="E-Mail-Adresse enthält …" />
          </div>
          <div>
            <label htmlFor="status" className="a-label">Status</label>
            <select id="status" name="status" defaultValue={status ?? ''} className="a-input">
              <option value="">Alle</option>
              {(['SENT', 'FAILED', 'PENDING'] as const).map((s) => <option key={s} value={s}>{EMAIL_STATUS_LABEL[s]}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="vorlage" className="a-label">Vorlage</label>
            <select id="vorlage" name="vorlage" defaultValue={template ?? ''} className="a-input">
              <option value="">Alle</option>
              {EMAIL_TEMPLATES.map((t) => <option key={t.key} value={t.key}>{t.name}</option>)}
              <option value="custom">Individuell / Test</option>
            </select>
          </div>
          <div className="flex items-end"><button className="btn btn-dark btn-sm" type="submit">Filtern</button></div>
        </form>
        {rows.length === 0 ? (
          <EmptyState title="Keine E-Mails gefunden" text="Sobald E-Mails versendet werden, erscheinen sie hier." />
        ) : (
          <div className="overflow-x-auto">
            <table className="a-table">
              <thead><tr><th>Zeitpunkt</th><th>Vorlage</th><th>Empfänger</th><th>Betreff</th><th>Status</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="whitespace-nowrap num-tabular">{r.createdAt.toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })}</td>
                    <td>{names.get(r.template) ?? 'Individuell'}</td>
                    <td className="break-all">{r.toAddress}</td>
                    <td className="max-w-xs"><Link href={`/admin/email/protokoll/${r.id}`} className="row-link">{r.subject}</Link>{r.error && <p className="mt-0.5 truncate text-xs text-danger-600">{r.error}</p>}</td>
                    <td><Badge tone={STATUS_TONE[r.status]}>{EMAIL_STATUS_LABEL[r.status]}{r.attempts > 1 ? ` · ${r.attempts}×` : ''}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} pages={pages} baseHref="/admin/email/protokoll" params={{ status, vorlage: template, q }} />
      </Card>
    </>
  );
}
