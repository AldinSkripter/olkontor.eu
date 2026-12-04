import Link from 'next/link';
import { requireAdmin } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { isSmtpConfigured } from '@/lib/settings';
import { EMAIL_TEMPLATES } from '@/lib/email/templates';
import { Badge, Card, Notice, PageHeader } from '@/components/admin/ui';

export const metadata = { title: 'E-Mail' };

const AUDIENCE = { customer: 'Kunde', admin: 'Administrator', manual: 'Manuell (CRM)' } as const;

export default async function EmailPage() {
  await requireAdmin();
  const [rows, smtp, failed] = await Promise.all([db.emailTemplate.findMany(), isSmtpConfigured(), db.emailLog.count({ where: { status: 'FAILED' } })]);
  const byKey = new Map(rows.map((r) => [r.key, r]));
  return (
    <>
      <PageHeader
        title="E-Mail"
        description="Vorlagen aller automatischen und manuellen E-Mails. Layout, Logo und Fußzeile (Firmendaten) werden automatisch ergänzt."
        actions={
          <Link href="/admin/email/protokoll" className="btn btn-outline btn-sm">
            E-Mail-Protokoll{failed ? ` (${failed} fehlgeschlagen)` : ''}
          </Link>
        }
      />
      {!smtp && (
        <Notice tone="warn">
          SMTP ist noch nicht konfiguriert – E-Mails werden protokolliert, aber nicht versendet. Anfragen und Nachrichten gehen dadurch <strong>nicht verloren</strong> und können später erneut gesendet werden.{' '}
          <Link href="/admin/einstellungen?gruppe=smtp" className="font-bold underline">SMTP einrichten</Link>
        </Notice>
      )}
      <Card pad={false}>
        <div className="overflow-x-auto">
          <table className="a-table">
            <thead>
              <tr>
                <th>Vorlage</th>
                <th>Empfänger</th>
                <th>Status</th>
                <th>Betreff</th>
              </tr>
            </thead>
            <tbody>
              {EMAIL_TEMPLATES.map((t) => {
                const row = byKey.get(t.key);
                return (
                  <tr key={t.key}>
                    <td>
                      <Link href={`/admin/email/${t.key}`} className="row-link">{t.name}</Link>
                      <p className="mt-0.5 max-w-md text-xs text-ink-600">{t.description}</p>
                    </td>
                    <td>{AUDIENCE[t.audience]}</td>
                    <td className="space-x-1 whitespace-nowrap">
                      {row && !row.enabled && !t.locked ? <Badge tone="red">Deaktiviert</Badge> : <Badge tone="gold">Aktiv</Badge>}
                      {row ? <Badge tone="blue">Angepasst</Badge> : <Badge>Standard</Badge>}
                    </td>
                    <td className="max-w-xs truncate text-ink-700">{row?.subject ?? t.subject}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
