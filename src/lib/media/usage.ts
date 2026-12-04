import 'server-only';
import { db } from '@/lib/db';
import { CONTENT } from '@/lib/content/registry';

export type MediaUsage = { key: string; label: string; draft: boolean }[];

/** Findet Inhaltsgruppen (Entwurf/veröffentlicht) und Datensätze, die „m:<id>“ referenzieren. */
export async function findMediaUsage(mediaId: string): Promise<MediaUsage> {
  const needle = `"m:${mediaId}"`;
  const rows = await db.contentEntry.findMany({ select: { key: true, draft: true, published: true } });
  const out: MediaUsage = [];
  for (const r of rows) {
    const label = (CONTENT as Record<string, { label: string }>)[r.key]?.label ?? r.key;
    if (r.published && JSON.stringify(r.published).includes(needle)) out.push({ key: r.key, label, draft: false });
    if (r.draft && JSON.stringify(r.draft).includes(needle)) out.push({ key: r.key, label, draft: true });
  }
  return out;
}

/** Entfernt Referenzen auf ein gelöschtes Medium aus allen Inhaltseinträgen (verhindert kaputte Bilder). */
export async function scrubMediaReferences(mediaId: string) {
  const ref = `m:${mediaId}`;
  const rows = await db.contentEntry.findMany();
  const strip = (v: unknown): unknown => {
    if (v === ref) return '';
    if (Array.isArray(v)) return v.map(strip);
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, strip(x)]));
    return v;
  };
  for (const r of rows) {
    const hit = (x: unknown) => x && JSON.stringify(x).includes(`"${ref}"`);
    if (hit(r.draft) || hit(r.published)) {
      await db.contentEntry.update({
        where: { key: r.key },
        data: {
          ...(hit(r.draft) ? { draft: strip(r.draft) as never } : {}),
          ...(hit(r.published) ? { published: strip(r.published) as never } : {}),
        },
      });
    }
  }
}
