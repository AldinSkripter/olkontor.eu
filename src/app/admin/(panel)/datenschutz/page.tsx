import Link from 'next/link';
import { requireAdmin } from '@/lib/auth/session';
import { env } from '@/lib/env';
import { getCompany } from '@/lib/settings';
import { CLEANUP_LABELS, ERROR_LOG_DAYS, getRetention, runCleanup, totalOf, type CleanupReport } from '@/lib/services/privacy';
import { Badge, Card, Flash, Notice, PageHeader } from '@/components/admin/ui';
import { ConfirmButton } from '@/components/admin/ConfirmButton';
import { runCleanupAction } from './actions';

export const metadata = { title: 'Datenschutz' };

export default async function PrivacyPage({ searchParams }: { searchParams: Promise<{ ok?: string; fehler?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const [retention, preview, company] = await Promise.all([getRetention(), runCleanup({ dryRun: true }), getCompany()]);
  const total = totalOf(preview);
  const base = company.siteUrl || 'https://www.ihre-domain.de';
  const cronEnabled = !!env.cronToken;

  const rules: [string, string][] = [
    ['Anfragen', `Status „Erledigt“, „Spam“ oder „Archiviert“, älter als ${retention.inquiryMonths} Monate, ohne aktive Geschäftsbeziehung (Kunde aktiv / Angebot / Abholungen)`],
    ['Kontaktnachrichten', `Alle außer „Neu“, älter als ${retention.messageMonths} Monate`],
    ['E-Mail-Protokoll', `Älter als ${retention.emailLogDays} Tage`],
    ['Audit-Log', `Älter als ${retention.auditDays} Tage`],
    ['Technische Daten', `Abgelaufene Sitzungen, Reset-Tokens und Rate-Limits sowie Fehlerprotokoll älter als ${ERROR_LOG_DAYS} Tage`],
  ];

  return (
    <>
      <PageHeader
        title="Datenschutz"
        description="Aufbewahrungsfristen, automatische Bereinigung und Hinweise zu Betroffenenrechten."
        actions={<Link href="/admin/einstellungen?gruppe=privacy" className="btn btn-outline btn-sm">Fristen ändern</Link>}
      />
      <Flash ok={sp.ok} error={sp.fehler} />
      <Notice tone="warn">
        Die Fristen sind <strong>Voreinstellungen</strong>, keine Rechtsberatung. Gesetzliche Aufbewahrungspflichten (z. B. für Angebote, Belege und Abholungen) müssen Sie gesondert prüfen – diese Datensätze werden hier nicht automatisch gelöscht.
      </Notice>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_1fr]">
        <Card title="Betroffene Datensätze (Vorschau)" pad={false} actions={<Badge tone={total ? 'gold' : 'neutral'}>{total} gesamt</Badge>}>
          <table className="a-table">
            <thead><tr><th>Kategorie</th><th className="text-right">Anzahl</th></tr></thead>
            <tbody>
              {(Object.keys(CLEANUP_LABELS) as (keyof CleanupReport)[]).map((k) => (
                <tr key={k}><td>{CLEANUP_LABELS[k]}</td><td className="num-tabular text-right font-bold">{preview[k]}</td></tr>
              ))}
            </tbody>
          </table>
          <div className="flex flex-wrap items-center gap-3 border-t border-ink-100 p-4">
            <ConfirmButton action={runCleanupAction} title="Bereinigung jetzt ausführen?" text={`${total} Datensätze werden unwiderruflich gelöscht. Die Aktion wird im Audit-Log protokolliert.`} confirmLabel="Jetzt löschen" className="btn btn-danger btn-sm" danger>
              Bereinigung jetzt ausführen
            </ConfirmButton>
            <span className="text-xs text-ink-600">Es wird nichts gelöscht, solange Sie nicht bestätigen.</span>
          </div>
        </Card>

        <Card title="Geltende Regeln" className="self-start">
          <dl className="space-y-3 text-sm">
            {rules.map(([k, v]) => (<div key={k}><dt className="font-bold">{k}</dt><dd className="text-ink-700">{v}</dd></div>))}
          </dl>
          <p className="mt-4 text-xs text-ink-600">Kunden-Stammdaten werden nicht automatisch entfernt. Löschen, Anonymisieren und Exportieren einzelner Personen erfolgt im <Link href="/admin/kunden" className="font-bold underline">CRM</Link> (Betroffenenrechte nach Art. 15–17 DSGVO).</p>
        </Card>
      </div>

      <Card title="Automatische Bereinigung per Plesk-Scheduler" className="mt-6">
        {cronEnabled ? (
          <p className="mb-3 text-sm"><Badge tone="gold">Aktiviert</Badge> Der Endpunkt ist durch <code>CRON_TOKEN</code> geschützt.</p>
        ) : (
          <Notice tone="warn">Der Endpunkt ist deaktiviert, weil <code>CRON_TOKEN</code> in der <code>.env</code> leer ist. Setzen Sie einen langen Zufallswert und starten Sie die App neu.</Notice>
        )}
        <p className="text-sm text-ink-700">Legen Sie in Plesk unter <strong>Websites &amp; Domains → Geplante Aufgaben</strong> eine Aufgabe „Befehl ausführen“ an (z. B. täglich 03:30 Uhr):</p>
        <pre className="mt-3 overflow-x-auto bg-ink-950 p-3 text-xs text-ivory-100">{`curl -fsS -X POST -H "Authorization: Bearer $CRON_TOKEN" ${base}/api/cron/cleanup`}</pre>
        <p className="mt-3 text-xs text-ink-600">Ersetzen Sie <code>$CRON_TOKEN</code> durch den Wert aus Ihrer <code>.env</code>. Die Antwort enthält die Anzahl der entfernten Datensätze je Kategorie. Zum Testen ohne Löschen: <code>?dryRun=1</code> anhängen.</p>
      </Card>
    </>
  );
}
