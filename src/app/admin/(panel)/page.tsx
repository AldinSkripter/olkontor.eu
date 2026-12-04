import Link from 'next/link';
import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/session';
import { getDocumentReadiness } from '@/lib/settings';
import { Badge, Card, EmptyState, Notice, PageHeader } from '@/components/admin/ui';
import { BarChart, DonutChart, LineChart, StackedBar, isEmptyData } from '@/components/admin/charts/charts';
import { InquiryStatusBadge } from '@/components/admin/crm/badges';
import { fmtDateTime } from '@/components/admin/crm/format';
import { CUSTOMER_STATUS_LABEL, SOURCE_LABEL } from '@/lib/labels';
import { formatLiters } from '@/lib/services/dashboard';
import { loadDashboard } from '@/lib/services/crm';

export const metadata: Metadata = { title: 'Dashboard' };

const AUDIT_LABEL: Record<string, string> = {
  'customer.created': 'Kunde angelegt',
  'customer.updated': 'Kundendaten geändert',
  'customer.note_added': 'Kommentar zu Kunde',
  'customer.contact_logged': 'Kontakt eingetragen',
  'customer.import': 'Kunden-Import',
  'customer.export_csv': 'Kunden-CSV exportiert',
  'customer.export_json': 'Datenauszug exportiert',
  'customer.gdpr_deleted': 'Kunde gelöscht (DSGVO)',
  'customer.gdpr_anonymized': 'Kunde anonymisiert (DSGVO)',
  'inquiry.status': 'Anfrage-Status geändert',
  'inquiry.note': 'Notiz zu Anfrage',
  'inquiry.deleted': 'Anfrage gelöscht',
  'message.status': 'Nachrichten-Status geändert',
  'message.deleted': 'Nachricht gelöscht',
  'email.sent_manual': 'E-Mail gesendet',
  'password.reset_completed': 'Passwort zurückgesetzt',
  'user.created_cli': 'Benutzer angelegt',
  'user.created': 'Benutzer angelegt',
  'password.changed': 'Passwort geändert',
  'pickup.created': 'Abholung geplant',
  'pickup.updated': 'Abholung geändert',
  'pickup.status': 'Abholungsstatus geändert',
  'pickup.mail_sent': 'Abholtermin per E-Mail gesendet',
  'offer.created': 'Angebot erstellt',
  'offer.updated': 'Angebot geändert',
  'offer.status': 'Angebotsstatus geändert',
  'offer.sent': 'Angebot versendet',
  'content.published': 'Inhalt veröffentlicht',
  'settings.saved': 'Einstellungen gespeichert',
};

const NOUN: Record<string, string> = { customer: 'Kunde', inquiry: 'Anfrage', message: 'Nachricht', pickup: 'Abholung', offer: 'Angebot', content: 'Inhalt', media: 'Medium', settings: 'Einstellungen', email: 'E-Mail', user: 'Benutzer', redirect: 'Weiterleitung', faq: 'FAQ' };

/** Lesbare Bezeichnung für Audit-Aktionen (bekannte Texte, sonst „Bereich: Aktion“) */
function auditLabel(action: string) {
  if (AUDIT_LABEL[action]) return AUDIT_LABEL[action];
  const [area, ...rest] = action.split('.');
  const verb = rest.join(' ').replace(/_/g, ' ');
  return `${NOUN[area] ?? area}: ${verb || 'Änderung'}`;
}

function Kpi({ label, value, hint, href, tone }: { label: string; value: string | number; hint?: string; href?: string; tone?: 'gold' }) {
  const inner = (
    <div className={`a-card h-full p-4 transition-colors ${href ? 'hover:border-ink-950' : ''} ${tone === 'gold' ? 'border-gold-500 bg-gold-50' : ''}`}>
      <p className="text-xs font-bold uppercase tracking-wider text-ink-600">{label}</p>
      <p className="num-tabular mt-1.5 font-display text-3xl font-bold leading-none">{value}</p>
      {hint && <p className="mt-2 text-xs text-ink-600">{hint}</p>}
    </div>
  );
  return href ? (
    <Link href={href} className="block">
      {inner}
    </Link>
  ) : (
    inner
  );
}

export default async function DashboardPage() {
  const user = await requireUser();
  const [d, readiness] = await Promise.all([loadDashboard(), getDocumentReadiness()]);
  const inquiriesData = d.months.map((m, i) => ({ label: m.label, value: d.inquiriesPerMonth[i] }));
  const growthData = d.months.map((m, i) => ({ label: m.label, value: d.customerGrowth[i] }));
  const litersData = d.months.map((m, i) => ({ label: m.label, value: d.litersPerMonth[i] }));
  const sourceData = d.sources.map((s) => ({ label: SOURCE_LABEL[s.key], value: s.value }));
  const statusData = d.statuses.map((s) => ({ label: CUSTOMER_STATUS_LABEL[s.key], value: s.value }));
  const noInquiries = isEmptyData(inquiriesData);

  type Activity = { at: Date; text: string; href?: string; who?: string };
  const activity: Activity[] = [
    ...d.recentInquiries.map((i) => ({ at: i.createdAt, text: `Neue Anfrage ${i.requestNumber} von ${i.companyName}`, href: `/admin/anfragen/${i.id}` })),
    ...d.audits.map((a) => ({ at: a.createdAt, text: auditLabel(a.action), who: a.userEmail ?? undefined })),
  ]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, 10);

  return (
    <>
      <PageHeader title="Dashboard" description={`Willkommen, ${user.name}. Alle Zahlen stammen aus Ihren erfassten Daten.`} />

      {!readiness.ready && (
        <Notice tone="warn">
          <strong>Einrichtung unvollständig.</strong> Für Angebote und rechtssichere Dokumente fehlen noch Angaben ({readiness.missing.length}).{' '}
          <Link href="/admin/einrichtung" className="font-bold underline">
            Jetzt zur Einrichtung
          </Link>
        </Notice>
      )}

      <section aria-label="Kennzahlen" className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        <Kpi label="Neue Anfragen" value={d.counts.newInquiries} href="/admin/anfragen?status=NEU" tone={d.counts.newInquiries > 0 ? 'gold' : undefined} hint="Status „Neu“" />
        <Kpi label="Offene Anfragen" value={d.counts.openInquiries} href="/admin/anfragen" hint="Neu, in Bearbeitung, beantwortet, Angebot" />
        <Kpi label="Neue Nachrichten" value={d.counts.newMessages} href="/admin/nachrichten?status=NEU" tone={d.counts.newMessages > 0 ? 'gold' : undefined} />
        <Kpi label="Aktive Kunden" value={d.counts.activeCustomers} href="/admin/kunden?status=AKTIV" hint={`von ${d.counts.totalCustomers} Kunden/Interessenten`} />
        <Kpi label="Geplante Abholungen" value={d.counts.plannedPickups} href="/admin/abholungen" hint="Geplant oder bestätigt, ab heute" />
        <Kpi label="Abgeschlossene Abholungen" value={d.counts.completedPickups} href="/admin/abholungen" />
        <Kpi label="Geschätzte Monatsmenge" value={formatLiters(d.estimatedLiters)} hint={`Schätzung aus Angaben aktiver Kunden${d.pipelineLiters ? ` · weitere ≈ ${formatLiters(d.pipelineLiters)} bei Interessenten` : ''}`} />
        <Kpi label="Tatsächlich abgeholt" value={formatLiters(d.actualLitersTotal)} hint={`davon ${formatLiters(d.actualLitersMonth)} im laufenden Monat`} />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Anfragen pro Monat (12 Monate)">
          {noInquiries ? <EmptyState title="Noch keine Anfragen" text="Sobald Anfragen eingehen, sehen Sie hier den Verlauf." /> : <BarChart data={inquiriesData} title="Anfragen pro Monat" unit="Anfragen" />}
        </Card>
        <Card title="Kundenwachstum (Bestand)">
          {d.counts.totalCustomers === 0 ? <EmptyState title="Noch keine Kunden" text="Kunden entstehen aus Anfragen oder werden manuell angelegt." /> : <LineChart data={growthData} title="Kundenbestand je Monat" unit="Kunden" />}
        </Card>
        <Card title="Abgeholte Ölmenge pro Monat">
          {isEmptyData(litersData) ? (
            <EmptyState title="Noch keine abgeschlossenen Abholungen" text="Tragen Sie bei abgeschlossenen Abholungen die tatsächliche Menge ein, dann erscheint hier der Verlauf." />
          ) : (
            <BarChart data={litersData} title="Abgeholte Menge pro Monat" unit="Liter" color="#b87a16" />
          )}
        </Card>
        <Card title="Herkunft der Anfragen">
          {sourceData.length === 0 ? (
            <EmptyState title="Noch keine Daten" text="Die Herkunft wird bei jeder Anfrage aus URL-Parametern und Referrer abgeleitet." />
          ) : (
            <>
              <DonutChart data={sourceData} title="Anfragen nach Herkunft" center="Anfragen" />
              <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-ink-100 pt-4 text-sm">
                <div>
                  <dt className="text-xs font-bold uppercase tracking-wider text-ink-600">Telefonklicks (gezählt)</dt>
                  <dd className="num-tabular font-display text-xl font-bold">{d.phoneClicks}</dd>
                </div>
                <div>
                  <dt className="text-xs font-bold uppercase tracking-wider text-ink-600">Formular-Absendungen</dt>
                  <dd className="num-tabular font-display text-xl font-bold">{d.formSubmits}</dd>
                </div>
              </dl>
            </>
          )}
          {sourceData.length === 0 && (d.phoneClicks > 0 || d.formSubmits > 0) && (
            <p className="mt-3 text-sm text-ink-700">Telefonklicks: {d.phoneClicks} · Formular-Absendungen: {d.formSubmits}</p>
          )}
        </Card>
        <Card title="Status der Kunden und Interessenten">
          {statusData.length === 0 ? <EmptyState title="Noch keine Kunden" /> : <StackedBar data={statusData} title="Verteilung der Kundenstatus" />}
        </Card>
        <Card title="Letzte Aktivitäten">
          {activity.length === 0 ? (
            <EmptyState title="Noch keine Aktivitäten" text="Anfragen und Änderungen im Administrationsbereich werden hier aufgelistet." />
          ) : (
            <ul className="divide-y divide-ink-100">
              {activity.map((a, i) => (
                <li key={i} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0">
                    {a.href ? (
                      <Link href={a.href} className="font-semibold underline decoration-gold-500 underline-offset-2">
                        {a.text}
                      </Link>
                    ) : (
                      <span className="font-semibold">{a.text}</span>
                    )}
                    {a.who && <span className="block truncate text-xs text-ink-600">{a.who}</span>}
                  </span>
                  <span className="shrink-0 whitespace-nowrap text-xs text-ink-600">{fmtDateTime(a.at)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {d.recentInquiries.length > 0 && (
        <Card title="Neueste Anfragen" className="mt-6" pad={false}>
          <div className="overflow-x-auto">
            <table className="a-table">
              <tbody>
                {d.recentInquiries.map((i) => (
                  <tr key={i.id}>
                    <td className="whitespace-nowrap">
                      <Link href={`/admin/anfragen/${i.id}`} className="row-link num-tabular">
                        {i.requestNumber}
                      </Link>
                    </td>
                    <td className="font-semibold">{i.companyName}</td>
                    <td className="hidden whitespace-nowrap sm:table-cell">{fmtDateTime(i.createdAt)}</td>
                    <td>
                      <InquiryStatusBadge status={i.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      <p className="mt-4 text-xs text-ink-600">
        <Badge>Hinweis</Badge> Die geschätzte Menge basiert auf Angaben der Kunden (Mengenstufen bzw. manuell gepflegte Werte) und ist keine gemessene Größe.
      </p>
    </>
  );
}
