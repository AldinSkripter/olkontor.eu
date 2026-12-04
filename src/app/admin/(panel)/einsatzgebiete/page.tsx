import { requireUser } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { AdminForm, ACheckbox, AInput, ASelect, ATextarea, SubmitButton } from '@/components/admin/AdminForm';
import { Badge, Card, EmptyState, Flash, Notice, PageHeader } from '@/components/admin/ui';
import { ItemShell } from '@/components/admin/cms/ItemShell';
import { LANDING_MIN_CHARS } from '@/lib/services/cms';
import { deleteArea, moveArea, saveArea } from './actions';

export const metadata = { title: 'Einsatzgebiete' };

type Area = { id: string; name: string; slug: string; kind: string; confirmed: boolean; landingEnabled: boolean; headline: string | null; intro: string | null; body: string | null; seoTitle: string | null; seoDescription: string | null };

function AreaForm({ item }: { item?: Area }) {
  return (
    <AdminForm action={saveArea} className="space-y-4" resetOnSuccess={!item}>
      {item && <input type="hidden" name="id" value={item.id} />}
      <div className="grid gap-4 sm:grid-cols-3">
        <AInput name="name" label="Name" required defaultValue={item?.name} />
        <AInput name="slug" label="Slug (URL)" defaultValue={item?.slug} hint="Leer = aus dem Namen. Landingpage: /einsatzgebiet/<slug>" />
        <ASelect
          name="kind"
          label="Art"
          defaultValue={item?.kind ?? 'CITY'}
          options={[
            { value: 'CITY', label: 'Stadt / Gemeinde' },
            { value: 'REGION', label: 'Region / Landkreis / Bundesland' },
          ]}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <ACheckbox name="confirmed" label="Vom Inhaber bestätigt (wird auf der Website angezeigt)" defaultChecked={item?.confirmed} hint="Nur Gebiete, in denen tatsächlich abgeholt wird." />
        <ACheckbox name="landingEnabled" label="Eigene Landingpage aktivieren" defaultChecked={item?.landingEnabled} hint={`Nur mit bestätigtem Gebiet und eigenem, einzigartigem Inhalt (mind. ${LANDING_MIN_CHARS} Zeichen).`} />
      </div>
      <AInput name="headline" label="Überschrift der Landingpage (H1)" defaultValue={item?.headline} hint="Text zwischen ** ** wird hervorgehoben." />
      <ATextarea name="intro" label="Einleitung" rows={3} defaultValue={item?.intro} />
      <ATextarea name="body" label="Haupttext" rows={9} defaultValue={item?.body} hint="Format: Absätze durch Leerzeile · **fett** · Listen mit „- “ · Zwischenüberschriften mit „## “. Bitte mit konkretem, ortsbezogenem Inhalt – keine Textbausteine, die in mehreren Städten identisch sind." />
      <div className="grid gap-4 sm:grid-cols-2">
        <AInput name="seoTitle" label="SEO-Titel" defaultValue={item?.seoTitle} hint="Leer = automatisch." />
        <ATextarea name="seoDescription" label="SEO-Beschreibung" rows={2} defaultValue={item?.seoDescription} />
      </div>
      <SubmitButton>{item ? 'Speichern' : 'Gebiet anlegen'}</SubmitButton>
    </AdminForm>
  );
}

export default async function AreasAdmin({ searchParams }: { searchParams: Promise<{ ok?: string; fehler?: string }> }) {
  await requireUser();
  const sp = await searchParams;
  const areas = await db.serviceArea.findMany({ orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] });
  return (
    <>
      <PageHeader title="Einsatzgebiete" description="Gebiete, in denen Öl-Kontor tätig ist, und optionale lokale Landingpages für die Suche." />
      <Flash ok={sp.ok} error={sp.fehler} />
      <Notice tone="warn">
        <strong>Nur bestätigte Gebiete werden angezeigt.</strong> Veröffentlichen Sie Gebiete und Landingpages erst, wenn der Inhaber den Einsatz dort bestätigt hat. Es werden bewusst keine Massen-Seiten erzeugt: Jede Landingpage braucht eigenen, ortsbezogenen Inhalt.
      </Notice>
      <Card title="Neues Einsatzgebiet" className="mb-5">
        <AreaForm />
      </Card>
      <Card title={`Gebiete (${areas.length})`} pad={false}>
        {areas.length === 0 ? (
          <EmptyState title="Noch keine Einsatzgebiete" />
        ) : (
          <ul>
            {areas.map((a, i) => (
              <ItemShell
                key={a.id}
                title={a.name}
                subtitle={a.landingEnabled ? `/einsatzgebiet/${a.slug}` : a.kind === 'REGION' ? 'Region' : 'Stadt / Gemeinde'}
                badges={
                  <>
                    {a.confirmed ? <Badge tone="dark">Bestätigt</Badge> : <Badge tone="red">Nicht bestätigt</Badge>}
                    {a.landingEnabled && <Badge tone="gold">Landingpage aktiv</Badge>}
                  </>
                }
                hidden={{ id: a.id }}
                move={moveArea}
                del={deleteArea}
                first={i === 0}
                last={i === areas.length - 1}
              >
                <AreaForm item={a} />
              </ItemShell>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
