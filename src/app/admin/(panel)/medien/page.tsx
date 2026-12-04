import Link from 'next/link';
import { requireUser } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { Badge, Card, EmptyState, Flash, PageHeader, Pagination } from '@/components/admin/ui';
import { MediaUploader } from './MediaUploader';

export const metadata = { title: 'Medien' };

const PER_PAGE = 24;

function thumbUrl(m: { fileBase: string; ext: string; kind: string; variants: number[] }) {
  if (m.kind !== 'image') return null;
  const v = [...m.variants].sort((a, b) => a - b);
  const w = v.find((x) => x >= 480) ?? v[v.length - 1];
  return w ? `/media/${m.fileBase}-${w}.webp` : `/media/${m.fileBase}.${m.ext}`;
}

export default async function MediaIndex({ searchParams }: { searchParams: Promise<{ q?: string; seite?: string; ok?: string; fehler?: string }> }) {
  await requireUser();
  const sp = await searchParams;
  const q = (sp.q ?? '').trim().slice(0, 80);
  const page = Math.max(1, Number(sp.seite) || 1);
  const where = q ? { OR: [{ originalName: { contains: q, mode: 'insensitive' as const } }, { alt: { contains: q, mode: 'insensitive' as const } }] } : {};
  const [total, items, missingAlt] = await Promise.all([
    db.media.count({ where }),
    db.media.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * PER_PAGE, take: PER_PAGE }),
    db.media.count({ where: { kind: 'image', OR: [{ alt: null }, { alt: '' }] } }),
  ]);

  return (
    <>
      <PageHeader title="Medien" description="Bilder und Dokumente für die Website. Bilder werden automatisch optimiert (WebP, mehrere Größen) und von Metadaten wie GPS-Daten bereinigt." />
      <Flash ok={sp.ok} error={sp.fehler} />
      <Card title="Hochladen" className="mb-5">
        <MediaUploader />
      </Card>
      <Card title={`Bibliothek (${total})`} pad={false}>
        <form className="flex gap-2 border-b border-ink-100 px-5 py-3" role="search">
          <input type="search" name="q" defaultValue={q} placeholder="Suchen (Dateiname, Alt-Text) …" aria-label="Medien suchen" className="a-input !min-h-9 min-w-0 flex-1 sm:max-w-xs" />
          <button className="btn btn-outline btn-sm">Suchen</button>
        </form>
        {missingAlt > 0 && (
          <p className="border-b border-ink-100 bg-gold-50 px-5 py-2.5 text-sm">
            <strong>{missingAlt}</strong> Bild(er) ohne Alt-Text. Alt-Texte verbessern Barrierefreiheit und Suchmaschinen-Auffindbarkeit.
          </p>
        )}
        {items.length === 0 ? (
          <EmptyState title={q ? 'Keine Treffer' : 'Noch keine Medien'} text={q ? 'Versuchen Sie einen anderen Suchbegriff.' : 'Laden Sie oben das erste Bild hoch.'} />
        ) : (
          <ul className="grid grid-cols-2 gap-4 p-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
            {items.map((m) => {
              const t = thumbUrl(m);
              return (
                <li key={m.id}>
                  <Link href={`/admin/medien/${m.id}`} className="group block border border-ink-200 bg-white hover:border-ink-950">
                    <span className="block aspect-[4/3] overflow-hidden bg-ivory-200">
                      {t ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={t} alt={m.alt ?? ''} loading="lazy" className="h-full w-full object-cover" />
                      ) : (
                        <span className="grid h-full place-items-center text-sm font-bold text-ink-600">PDF</span>
                      )}
                    </span>
                    <span className="block truncate px-2.5 pt-2 text-sm font-semibold">{m.originalName}</span>
                    <span className="flex flex-wrap items-center gap-1.5 px-2.5 pb-2 pt-1 text-xs text-ink-600">
                      {m.width ? `${m.width}×${m.height}` : m.ext.toUpperCase()}
                      {m.kind === 'image' && !m.alt && <Badge tone="red">Alt fehlt</Badge>}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        <Pagination page={page} pages={Math.ceil(total / PER_PAGE)} baseHref="/admin/medien" params={{ q }} />
      </Card>
    </>
  );
}
