import Link from 'next/link';
import { requireAdmin } from '@/lib/auth/session';
import { getSettingsForAdmin } from '@/lib/settings';
import { SETTING_DEFS, SETTING_GROUPS, type SettingGroupId } from '@/lib/settings-defs';
import { Card, Notice, PageHeader } from '@/components/admin/ui';
import { SettingsForm, type SettingsValues } from '@/components/admin/system/SettingsForm';
import { SmtpTestForm } from '@/components/admin/system/SmtpTestForm';

export const metadata = { title: 'Einstellungen' };

// Marketing hat eine eigene Seite
const TAB_GROUPS = SETTING_GROUPS.filter((g) => g.id !== 'marketing');

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ gruppe?: string }> }) {
  const user = await requireAdmin();
  const { gruppe } = await searchParams;
  const group = (TAB_GROUPS.find((g) => g.id === gruppe)?.id ?? 'company') as SettingGroupId;
  const meta = TAB_GROUPS.find((g) => g.id === group)!;
  const values = (await getSettingsForAdmin()) as SettingsValues;
  const defs = SETTING_DEFS.filter((d) => d.group === group);

  return (
    <>
      <PageHeader title="Einstellungen" description="Unternehmensdaten, rechtliche Angaben, E-Mail und Datenschutz. Änderungen wirken sofort auf Website, E-Mails und Angebote." />
      <nav aria-label="Einstellungsgruppen" className="mb-6 flex flex-wrap gap-2">
        {TAB_GROUPS.map((g) => (
          <Link
            key={g.id}
            href={`/admin/einstellungen?gruppe=${g.id}`}
            aria-current={g.id === group ? 'page' : undefined}
            className={`rounded-sm border px-3.5 py-2 text-sm font-bold transition-colors ${g.id === group ? 'border-ink-950 bg-ink-950 text-ivory-50' : 'border-ink-300 bg-white hover:border-ink-950'}`}
          >
            {g.title}
          </Link>
        ))}
      </nav>

      {group === 'legal' && (
        <Notice tone="warn">
          Tragen Sie hier nur geprüfte Angaben ein. Fehlende Pflichtangaben werden im Impressum und auf Angeboten als „noch nicht hinterlegt“ markiert; der Versand von Angeboten ist bis zur Vollständigkeit gesperrt.
        </Notice>
      )}
      {group === 'privacy' && (
        <Notice>
          Die Fristen steuern die Bereinigung unter <Link href="/admin/datenschutz" className="font-bold underline">Datenschutz</Link>. Es werden keine rechtlichen Aufbewahrungspflichten (z. B. für Angebote und Rechnungen) automatisch berücksichtigt – bitte prüfen Sie diese mit Ihrer Steuerberatung.
        </Notice>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <Card title={meta.title}>
          <p className="mb-5 text-sm text-ink-600">{meta.description}</p>
          <SettingsForm group={group} defs={defs} values={values} />
        </Card>
        {group === 'smtp' && (
          <Card title="Verbindung testen" className="self-start">
            <SmtpTestForm defaultTo={user.email} />
            <p className="mt-4 text-xs text-ink-600">Plesk-Hinweis: Als Host meist <code>localhost</code> oder der Mailserver der Domain, Port 587 (STARTTLS) bzw. 465 (SSL/TLS).</p>
          </Card>
        )}
      </div>
    </>
  );
}
