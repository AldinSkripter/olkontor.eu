import Link from 'next/link';
import { requireAdmin } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { getCompany, getSettingsForAdmin } from '@/lib/settings';
import { SETTING_DEFS } from '@/lib/settings-defs';
import { SOURCE_LABEL } from '@/lib/labels';
import { Card, EmptyState, Notice, PageHeader } from '@/components/admin/ui';
import { SettingsForm, type SettingsValues } from '@/components/admin/system/SettingsForm';
import { UtmBuilder } from '@/components/admin/system/UtmBuilder';

export const metadata = { title: 'Marketing' };

const DAYS = 90;
const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000);

export default async function MarketingPage() {
  await requireAdmin();
  const since = daysAgo(DAYS);
  const [values, company, bySource, byCampaign, events, eventsBySource, inquiryTotal] = await Promise.all([
    getSettingsForAdmin(),
    getCompany(),
    db.inquiry.groupBy({ by: ['sourceCategory'], where: { createdAt: { gte: since }, status: { not: 'SPAM' } }, _count: { _all: true }, orderBy: { _count: { sourceCategory: 'desc' } } }),
    db.inquiry.groupBy({ by: ['utmSource', 'utmMedium', 'utmCampaign'], where: { createdAt: { gte: since }, status: { not: 'SPAM' }, OR: [{ utmCampaign: { not: null } }, { utmSource: { not: null } }] }, _count: { _all: true }, orderBy: { _count: { utmCampaign: 'desc' } }, take: 15 }),
    db.conversionEvent.groupBy({ by: ['type'], where: { createdAt: { gte: since } }, _count: { _all: true } }),
    db.conversionEvent.groupBy({ by: ['type', 'source'], where: { createdAt: { gte: since } }, _count: { _all: true } }),
    db.inquiry.count({ where: { createdAt: { gte: since }, status: { not: 'SPAM' } } }),
  ]);
  const defs = SETTING_DEFS.filter((d) => d.group === 'marketing');
  const typeLabel: Record<string, string> = { phone_click: 'Telefonklicks', form_submit: 'Formular gesendet' };
  const enabled = values['marketing.enabled'] === true;
  const ids = ['marketing.gtmId', 'marketing.ga4Id', 'marketing.adsId'].filter((k) => values[k]);
  const landing = `${company.siteUrl || 'https://www.ihre-domain.de'}/altspeiseoel-verkaufen`;

  const checklist: [string, boolean, string][] = [
    ['Google-Ads-Konto verknüpft und Conversion-ID (AW-…) eingetragen', !!values['marketing.adsId'], 'Unter Ziele → Conversions im Google-Ads-Konto zu finden.'],
    ['Conversion „Formular gesendet“ angelegt, Label eingetragen', !!values['marketing.adsFormLabel'], 'Ereignis wird nach erfolgreichem Absenden der Anfrage ausgelöst (nur mit Einwilligung).'],
    ['Conversion „Telefonklick“ angelegt, Label eingetragen', !!values['marketing.adsPhoneLabel'], 'Ereignis wird beim Klick auf die Telefonnummer ausgelöst (nur mit Einwilligung).'],
    ['Tracking aktiviert (Cookie-Auswahl wird angezeigt)', enabled, 'Ohne Aktivierung werden keinerlei Skripte geladen.'],
    ['Zielseite /altspeiseoel-verkaufen in den Anzeigen verwendet', false, 'Manuell prüfen – nutzen Sie den UTM-Link-Generator unten.'],
    ['Datenschutzerklärung nennt die eingesetzten Dienste', false, 'Vor Aktivierung rechtlich prüfen lassen.'],
  ];

  return (
    <>
      <PageHeader title="Marketing" description="Tracking, Google-Ads-Vorbereitung und echte Quellenstatistik Ihrer Anfragen." />
      <Notice tone="warn">
        <strong>Standardmäßig ausgeschaltet.</strong> Solange „Marketing- und Tracking-Funktionen“ nicht aktiviert ist, werden keine Skripte oder Cookies von Google geladen. Nach der Aktivierung werden sie erst geladen, <strong>nachdem Besucher aktiv eingewilligt haben</strong>; die Einwilligung kann jederzeit widerrufen werden. Lassen Sie die Datenschutzerklärung vor der Aktivierung prüfen.
      </Notice>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_1fr]">
        <Card title="Einstellungen">
          <SettingsForm group="marketing" defs={defs} values={values as SettingsValues} />
        </Card>
        <Card title="Google-Ads-Checkliste" className="self-start">
          <ul className="space-y-3 text-sm">
            {checklist.map(([label, done, hint]) => (
              <li key={label} className="flex gap-3">
                <span aria-hidden="true" className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-sm border text-xs font-bold ${done ? 'border-ink-950 bg-gold-500' : 'border-ink-300 bg-white'}`}>{done ? '✓' : ''}</span>
                <span><span className="font-semibold">{label}</span><br /><span className="text-xs text-ink-600">{hint}</span><span className="sr-only">{done ? ' (erledigt)' : ' (offen)'}</span></span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-ink-600">Konfigurierte IDs: {ids.length ? ids.map((k) => k.replace('marketing.', '')).join(', ') : 'keine'}.</p>
        </Card>
      </div>

      <h2 className="mb-3 mt-10 font-display text-xl font-bold">Echte Quellenstatistik (letzte {DAYS} Tage)</h2>
      <p className="mb-4 max-w-3xl text-sm text-ink-600">Es werden ausschließlich tatsächlich eingegangene Anfragen und anonym gezählte Ereignisse angezeigt. Die Herkunft stammt aus UTM-Parametern bzw. dem Referrer zum Zeitpunkt des Absendens – es werden keine Besucher verfolgt.</p>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={`Anfragen nach Herkunft (${inquiryTotal})`} pad={false}>
          {bySource.length === 0 ? (
            <EmptyState title="Noch keine Anfragen" text="Sobald Anfragen eingehen, sehen Sie hier, woher sie stammen." />
          ) : (
            <table className="a-table"><thead><tr><th>Herkunft</th><th className="text-right">Anfragen</th></tr></thead><tbody>
              {bySource.map((r) => <tr key={r.sourceCategory}><td>{SOURCE_LABEL[r.sourceCategory]}</td><td className="num-tabular text-right font-bold">{r._count._all}</td></tr>)}
            </tbody></table>
          )}
        </Card>
        <Card title="Kampagnen (UTM)" pad={false}>
          {byCampaign.length === 0 ? (
            <EmptyState title="Keine Kampagnendaten" text="Anfragen über Links mit UTM-Parametern erscheinen hier." />
          ) : (
            <div className="overflow-x-auto"><table className="a-table"><thead><tr><th>Quelle</th><th>Medium</th><th>Kampagne</th><th className="text-right">Anfragen</th></tr></thead><tbody>
              {byCampaign.map((r, i) => <tr key={i}><td>{r.utmSource ?? '–'}</td><td>{r.utmMedium ?? '–'}</td><td>{r.utmCampaign ?? '–'}</td><td className="num-tabular text-right font-bold">{r._count._all}</td></tr>)}
            </tbody></table></div>
          )}
        </Card>
        <Card title="Ereignisse (anonym gezählt)" pad={false} className="lg:col-span-2">
          {events.length === 0 ? (
            <EmptyState title="Noch keine Ereignisse" text="Telefonklicks und gesendete Formulare werden ohne Personenbezug gezählt." />
          ) : (
            <div className="overflow-x-auto"><table className="a-table"><thead><tr><th>Ereignis</th><th className="text-right">Gesamt</th><th>Nach Herkunft</th></tr></thead><tbody>
              {events.map((e) => (
                <tr key={e.type}>
                  <td>{typeLabel[e.type] ?? e.type}</td>
                  <td className="num-tabular text-right font-bold">{e._count._all}</td>
                  <td className="text-ink-700">{eventsBySource.filter((x) => x.type === e.type).map((x) => `${SOURCE_LABEL[x.source]}: ${x._count._all}`).join(' · ')}</td>
                </tr>
              ))}
            </tbody></table></div>
          )}
        </Card>
      </div>

      <h2 className="mb-3 mt-10 font-display text-xl font-bold">UTM-Link-Generator</h2>
      <Card>
        <UtmBuilder baseUrl={landing} />
        <p className="mt-4 text-xs text-ink-600">
          Die Conversion-Landingpage ist <Link href="/altspeiseoel-verkaufen" className="font-bold underline">/altspeiseoel-verkaufen</Link>. Ist keine Domain hinterlegt, ersetzen Sie die Platzhalter-Domain oben.
        </p>
      </Card>
    </>
  );
}
