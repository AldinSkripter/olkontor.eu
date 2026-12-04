import Link from 'next/link';
import { requireUser } from '@/lib/auth/session';
import type { ActionState } from '@/lib/admin/form';
import { db } from '@/lib/db';
import { AdminForm, ACheckbox, AInput, ATextarea, SubmitButton } from '@/components/admin/AdminForm';
import { Badge, Card, EmptyState, Flash, Notice, PageHeader } from '@/components/admin/ui';
import { ItemShell } from '@/components/admin/cms/ItemShell';
import { deleteListItem, moveListItem, saveOilType, saveService, saveTargetGroup } from './actions';

export const metadata = { title: 'Leistungen' };

const TABS = [
  { id: 'leistungen', label: 'Leistungen' },
  { id: 'zielgruppen', label: 'Zielgruppen' },
  { id: 'oelarten', label: 'Ölarten' },
] as const;

type SimpleItem = { id: string; title: string; summary: string; href: string | null; published: boolean };

function SimpleForm({ item, action }: { item?: SimpleItem; action: (prev: ActionState, fd: FormData) => Promise<ActionState> }) {
  return (
    <AdminForm action={action} className="space-y-4" resetOnSuccess={!item}>
      {item && <input type="hidden" name="id" value={item.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <AInput name="title" label="Titel" required defaultValue={item?.title} />
        <AInput name="href" label="Link (optional)" defaultValue={item?.href} hint="Interner Pfad, z. B. /altspeiseoel-ankauf" />
      </div>
      <ATextarea name="summary" label="Kurztext" required rows={3} defaultValue={item?.summary} />
      <ACheckbox name="published" label="Auf der Website anzeigen" defaultChecked={item ? item.published : true} />
      <SubmitButton>{item ? 'Speichern' : 'Anlegen'}</SubmitButton>
    </AdminForm>
  );
}

export default async function ServicesAdmin({ searchParams }: { searchParams: Promise<{ tab?: string; ok?: string; fehler?: string }> }) {
  await requireUser();
  const sp = await searchParams;
  const tab = TABS.find((t) => t.id === sp.tab)?.id ?? 'leistungen';
  const order = [{ sortOrder: 'asc' as const }, { id: 'asc' as const }];
  const [services, groups, oils] = await Promise.all([
    tab === 'leistungen' ? db.service.findMany({ orderBy: order }) : [],
    tab === 'zielgruppen' ? db.targetGroup.findMany({ orderBy: order }) : [],
    tab === 'oelarten' ? db.oilType.findMany({ orderBy: order }) : [],
  ]);

  return (
    <>
      <PageHeader title="Leistungen" description="Leistungen, Zielgruppen und Ölarten, die auf der Startseite und den Unterseiten angezeigt werden." />
      <Flash ok={sp.ok} error={sp.fehler} />
      <nav aria-label="Bereiche" className="mb-5 flex gap-1 border-b border-ink-200">
        {TABS.map((t) => (
          <Link key={t.id} href={`/admin/leistungen?tab=${t.id}`} aria-current={t.id === tab ? 'page' : undefined} className={`-mb-px border-b-2 px-4 py-2 text-sm font-bold ${t.id === tab ? 'border-gold-500 text-ink-950' : 'border-transparent text-ink-600 hover:text-ink-950'}`}>
            {t.label}
          </Link>
        ))}
      </nav>

      {tab === 'leistungen' && (
        <>
          <Card title="Neue Leistung" className="mb-5">
            <SimpleForm action={saveService} />
          </Card>
          <Card title={`Leistungen (${services.length})`} pad={false}>
            {services.length === 0 ? (
              <EmptyState title="Noch keine Leistungen" />
            ) : (
              <ul>
                {services.map((s, i) => (
                  <ItemShell key={s.id} title={s.title} subtitle={s.href} badges={s.published ? <Badge tone="dark">Sichtbar</Badge> : <Badge>Ausgeblendet</Badge>} hidden={{ id: s.id, model: 'service' }} move={moveListItem} del={deleteListItem} first={i === 0} last={i === services.length - 1}>
                    <SimpleForm item={s} action={saveService} />
                  </ItemShell>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}

      {tab === 'zielgruppen' && (
        <>
          <Card title="Neue Zielgruppe" className="mb-5">
            <SimpleForm action={saveTargetGroup} />
          </Card>
          <Card title={`Zielgruppen (${groups.length})`} pad={false}>
            {groups.length === 0 ? (
              <EmptyState title="Noch keine Zielgruppen" />
            ) : (
              <ul>
                {groups.map((g, i) => (
                  <ItemShell key={g.id} title={g.title} subtitle={g.href} badges={g.published ? <Badge tone="dark">Sichtbar</Badge> : <Badge>Ausgeblendet</Badge>} hidden={{ id: g.id, model: 'targetGroup' }} move={moveListItem} del={deleteListItem} first={i === 0} last={i === groups.length - 1}>
                    <SimpleForm item={g} action={saveTargetGroup} />
                  </ItemShell>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}

      {tab === 'oelarten' && (
        <>
          <Notice>
            Ölarten erscheinen im Abschnitt „Was wir abholen“ und – sofern „Im Anfrageformular“ aktiv ist – in der Auswahl des Formulars. Einträge mit „Wird abgeholt = aus“ dienen der Abgrenzung (z. B. Mineralöle). Die Liste ist erst nach Bestätigung durch den Inhaber verbindlich (siehe Einrichtung).
          </Notice>
          <Card title="Neue Ölart" className="mb-5">
            <OilForm />
          </Card>
          <Card title={`Ölarten (${oils.length})`} pad={false}>
            {oils.length === 0 ? (
              <EmptyState title="Noch keine Ölarten" />
            ) : (
              <ul>
                {oils.map((o, i) => (
                  <ItemShell
                    key={o.id}
                    title={o.label}
                    subtitle={o.description}
                    badges={
                      <>
                        {o.acceptedHint ? <Badge tone="dark">Wird abgeholt</Badge> : <Badge tone="red">Abgrenzung</Badge>}
                        {o.showInForm && <Badge tone="gold">Im Formular</Badge>}
                        {!o.published && <Badge>Ausgeblendet</Badge>}
                      </>
                    }
                    hidden={{ id: o.id, model: 'oilType' }}
                    move={moveListItem}
                    del={deleteListItem}
                    first={i === 0}
                    last={i === oils.length - 1}
                  >
                    <OilForm item={o} />
                  </ItemShell>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}
    </>
  );
}

function OilForm({ item }: { item?: { id: string; label: string; description: string | null; acceptedHint: boolean; showInForm: boolean; published: boolean } }) {
  return (
    <AdminForm action={saveOilType} className="space-y-4" resetOnSuccess={!item}>
      {item && <input type="hidden" name="id" value={item.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <AInput name="label" label="Bezeichnung" required defaultValue={item?.label} />
        <AInput name="description" label="Beschreibung (optional)" defaultValue={item?.description} />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <ACheckbox name="acceptedHint" label="Wird abgeholt" defaultChecked={item ? item.acceptedHint : true} hint="Aus = Abgrenzung (nicht abgeholt)" />
        <ACheckbox name="showInForm" label="Im Anfrageformular wählbar" defaultChecked={item ? item.showInForm : true} />
        <ACheckbox name="published" label="Auf der Website anzeigen" defaultChecked={item ? item.published : true} />
      </div>
      <SubmitButton>{item ? 'Speichern' : 'Anlegen'}</SubmitButton>
    </AdminForm>
  );
}
