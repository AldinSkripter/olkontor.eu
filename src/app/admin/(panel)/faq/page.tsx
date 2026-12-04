import { requireUser } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { AdminForm, ACheckbox, AInput, ATextarea, SubmitButton } from '@/components/admin/AdminForm';
import { Badge, Card, EmptyState, Flash, PageHeader } from '@/components/admin/ui';
import { ItemShell } from '@/components/admin/cms/ItemShell';
import { deleteFaq, moveFaq, saveFaq } from './actions';

export const metadata = { title: 'FAQ' };

type Faq = { id: string; question: string; answer: string; category: string | null; published: boolean };

function FaqForm({ item }: { item?: Faq }) {
  return (
    <AdminForm action={saveFaq} className="space-y-4" resetOnSuccess={!item}>
      {item && <input type="hidden" name="id" value={item.id} />}
      <AInput name="question" label="Frage" required defaultValue={item?.question} />
      <ATextarea name="answer" label="Antwort" required rows={6} defaultValue={item?.answer} hint="Absätze durch Leerzeile · **fett** · Listen mit „- “. Nur bestätigte Aussagen – keine erfundenen Preise, Fristen oder Garantien." />
      <div className="grid gap-4 sm:grid-cols-2">
        <AInput name="category" label="Kategorie (optional)" defaultValue={item?.category} />
        <ACheckbox name="published" label="Auf der Website anzeigen" defaultChecked={item ? item.published : true} className="sm:pt-6" />
      </div>
      <SubmitButton>{item ? 'Speichern' : 'Anlegen'}</SubmitButton>
    </AdminForm>
  );
}

export default async function FaqAdmin({ searchParams }: { searchParams: Promise<{ ok?: string; fehler?: string }> }) {
  await requireUser();
  const sp = await searchParams;
  const faqs = await db.faq.findMany({ orderBy: [{ sortOrder: 'asc' }, { question: 'asc' }] });
  return (
    <>
      <PageHeader title="FAQ" description="Häufig gestellte Fragen für die Startseite und die FAQ-Seite (inkl. strukturierter Daten für Suchmaschinen). Die Reihenfolge entspricht der Anzeige." />
      <Flash ok={sp.ok} error={sp.fehler} />
      <Card title="Neue Frage" className="mb-5">
        <FaqForm />
      </Card>
      <Card title={`Fragen (${faqs.length})`} pad={false}>
        {faqs.length === 0 ? (
          <EmptyState title="Noch keine Fragen" />
        ) : (
          <ul>
            {faqs.map((f, i) => (
              <ItemShell key={f.id} title={f.question} subtitle={f.category} badges={f.published ? <Badge tone="dark">Sichtbar</Badge> : <Badge>Ausgeblendet</Badge>} hidden={{ id: f.id }} move={moveFaq} del={deleteFaq} first={i === 0} last={i === faqs.length - 1}>
                <FaqForm item={f} />
              </ItemShell>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
