import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { requireUser } from '@/lib/auth/session';
import { resolveMediaUrl } from '@/lib/media-url';
import { euro, isTradeCategory, TRADE_CATEGORIES } from '@/lib/trade';
import { ACheckbox, AInput, AdminForm, ASelect, ATextarea, SubmitButton } from '@/components/admin/AdminForm';
import { ConfirmButton } from '@/components/admin/ConfirmButton';
import { MediaPicker } from '@/components/admin/cms/MediaPicker';
import { Badge, Card, EmptyState, Flash, PageHeader, Pagination } from '@/components/admin/ui';
import { archiveListing, deleteListing, saveListing } from './actions';

export const metadata = { title: 'Fahrzeughandel' };

export default async function TradeAdminPage({ searchParams }: { searchParams: Promise<{ bearbeiten?: string; seite?: string; ok?: string; fehler?: string }> }) {
  await requireUser();
  const { bearbeiten, seite, ok, fehler } = await searchParams;
  const pageSize = 25;
  const count = await db.tradeListing.count();
  const pages = Math.max(1, Math.ceil(count / pageSize));
  const page = Math.max(1, Math.min(pages, Number.parseInt(seite ?? '', 10) || 1));
  const [listings, current] = await Promise.all([
    db.tradeListing.findMany({ orderBy: [{ published: 'desc' }, { updatedAt: 'desc' }], skip: (page - 1) * pageSize, take: pageSize }),
    typeof bearbeiten === 'string' ? db.tradeListing.findUnique({ where: { id: bearbeiten } }) : null,
  ]);
  if (bearbeiten && !current) notFound();
  const image = await resolveMediaUrl(current?.imageRef, 320);

  return (
    <>
      <PageHeader title="Fahrzeughandel" description="Verkaufsangebote verwalten und An- und Verkaufsanfragen bearbeiten." actions={
        <>
          <Link className="btn btn-outline btn-sm" href="/admin/nachrichten?q=Fahrzeughandel">Handelsanfragen</Link>
          <Link className="btn btn-outline btn-sm" href="/fahrzeughandel">Öffentliche Seite</Link>
        </>
      } />
      <Flash ok={ok} error={fehler} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <Card title="Verkaufsangebote" pad={false} className="self-start">
          {listings.length === 0 ? <EmptyState title="Noch keine Verkaufsangebote" /> : (
            <div className="overflow-x-auto">
              <table className="a-table">
                <thead><tr><th>Inserat</th><th>Preis</th><th>Status</th></tr></thead>
                <tbody>{listings.map((item) => (
                  <tr key={item.id}>
                    <td><Link className="row-link" href={`?bearbeiten=${item.id}&seite=${page}`}>{item.title}</Link>
                      {isTradeCategory(item.category) && <p className="text-xs text-ink-600">{TRADE_CATEGORIES[item.category]}</p>}
                    </td>
                    <td className="whitespace-nowrap">{item.priceCents == null ? 'Auf Anfrage' : euro(item.priceCents)}</td>
                    <td><Badge tone={item.published ? 'gold' : 'neutral'}>{item.published ? 'Online' : 'Ausgeblendet'}</Badge></td>
                  </tr>
                ))}</tbody>
              </table>
              <Pagination page={page} pages={pages} baseHref="/admin/fahrzeughandel" />
            </div>
          )}
        </Card>
        <Card title={current ? 'Angebot bearbeiten' : 'Neues Verkaufsangebot'} actions={current && <Link href="/admin/fahrzeughandel" className="text-sm font-bold underline">Neu</Link>}>
          <AdminForm action={saveListing} key={current?.id ?? 'new'}>
            <input type="hidden" name="id" value={current?.id ?? ''} />
            <AInput name="title" label="Titel" required defaultValue={current?.title} maxLength={120} />
            <ASelect name="category" label="Kategorie" required placeholder="Bitte auswählen" defaultValue={current?.category}
              options={Object.entries(TRADE_CATEGORIES).map(([value, label]) => ({ value, label }))} />
            <ATextarea name="description" label="Beschreibung" required defaultValue={current?.description} />
            <AInput name="price" label="Gesamtpreis in EUR" inputMode="decimal" hint="Leer lassen für „Preis auf Anfrage“."
              defaultValue={current?.priceCents != null ? (current.priceCents / 100).toFixed(2).replace('.', ',') : ''} />
            <MediaPicker name="imageRef" label="Bild" value={current?.imageRef ?? ''} preview={image && current ? { url: image, alt: current.title } : undefined} />
            <ACheckbox name="published" label="Auf der Website veröffentlichen" defaultChecked={current?.published} />
            <SubmitButton>Angebot speichern</SubmitButton>
          </AdminForm>
          {current && (
            <div className="mt-5 flex flex-wrap items-start gap-3 border-t border-ink-200 pt-4">
              {current.published && (
                <AdminForm action={archiveListing} key={current.id}>
                  <input type="hidden" name="id" value={current.id} />
                  <SubmitButton className="btn btn-outline btn-sm">Angebot ausblenden</SubmitButton>
                </AdminForm>
              )}
              <ConfirmButton
                action={deleteListing}
                hidden={{ id: current.id }}
                title="Angebot löschen?"
                text={`„${current.title}“ wird endgültig gelöscht.`}
                confirmLabel="Endgültig löschen"
                className="btn btn-danger btn-sm"
                danger
              >
                Angebot löschen
              </ConfirmButton>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
