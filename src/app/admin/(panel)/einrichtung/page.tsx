import Link from 'next/link';
import { requireAdmin } from '@/lib/auth/session';
import { loadChecklist } from '@/lib/services/checklist';
import { Badge, Card, Notice, PageHeader } from '@/components/admin/ui';
import { ChecklistItemForm } from '@/components/admin/system/ChecklistItemForm';

export const metadata = { title: 'Einrichtung' };

export default async function SetupPage() {
  await requireAdmin();
  const { items, summary } = await loadChecklist();
  const sections = [...new Set(items.map((i) => i.section))];
  return (
    <>
      <PageHeader title="Einrichtung" description="Checkliste der Angaben, die der Inhaber vor der Veröffentlichung bestätigen oder eintragen muss. Alles lässt sich ohne Änderung am Quellcode pflegen." />

      <Card className="mb-6">
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <p className="a-label">Vor Veröffentlichung erforderlich</p>
            <p className="font-display text-3xl font-bold num-tabular">{summary.requiredDone} <span className="text-ink-400">/ {summary.requiredTotal}</span></p>
            <div className="mt-2 h-2.5 w-full bg-ivory-200" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={summary.requiredPercent} aria-label="Fortschritt der erforderlichen Punkte">
              <div className="h-full bg-gold-500" style={{ width: `${summary.requiredPercent}%` }} />
            </div>
          </div>
          <div>
            <p className="a-label">Gesamt inkl. optionaler Punkte</p>
            <p className="font-display text-3xl font-bold num-tabular">{summary.done} <span className="text-ink-400">/ {summary.total}</span></p>
            <div className="mt-2 h-2.5 w-full bg-ivory-200" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={summary.percent} aria-label="Gesamtfortschritt">
              <div className="h-full bg-ink-950" style={{ width: `${summary.percent}%` }} />
            </div>
          </div>
        </div>
      </Card>

      {summary.readyToPublish ? (
        <Notice>Alle erforderlichen Punkte sind erledigt. Prüfen Sie abschließend die Rechtstexte und führen Sie einen Testlauf (Anfrage senden, E-Mail erhalten) durch.</Notice>
      ) : (
        <Notice tone="warn">Es fehlen noch erforderliche Angaben. Bis dahin sollte die Website nicht öffentlich beworben werden.</Notice>
      )}

      <div className="space-y-6">
        {sections.map((section) => (
          <Card key={section} title={section} pad={false}>
            <ul className="divide-y divide-ink-100">
              {items.filter((i) => i.section === section).map((i) => (
                <li key={i.id} className="flex gap-4 p-4 sm:p-5">
                  <span aria-hidden="true" className={`mt-1 grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 text-xs font-bold ${i.done ? 'border-ink-950 bg-gold-500' : 'border-ink-300 bg-white text-ink-400'}`}>{i.done ? '✓' : ''}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base font-bold">{i.label}</h3>
                      <Badge tone={i.required ? 'dark' : 'neutral'}>{i.required ? 'Vor Veröffentlichung erforderlich' : 'Optional'}</Badge>
                      <span className="sr-only">{i.done ? 'Status: erledigt' : 'Status: offen'}</span>
                      {i.done && <Badge tone="gold">{i.source === 'auto' ? 'Automatisch erkannt' : 'Manuell bestätigt'}</Badge>}
                    </div>
                    <p className="mt-1 text-sm text-ink-600">{i.description}</p>
                    {i.value && <p className="mt-1 text-sm"><span className="text-ink-600">Bestätigter Wert: </span><strong>{i.value}</strong></p>}
                    {i.note && <p className="mt-1 text-sm text-ink-600">Notiz: {i.note}</p>}
                    {i.href && (
                      <Link href={i.href} className="mt-2 inline-block text-sm font-bold underline decoration-gold-500 decoration-2 underline-offset-4">
                        Zur Konfiguration →
                      </Link>
                    )}
                    {i.manual && <ChecklistItemForm id={i.id} valueLabel={i.valueLabel} done={i.manualDone} value={i.value} note={i.note} />}
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
    </>
  );
}
