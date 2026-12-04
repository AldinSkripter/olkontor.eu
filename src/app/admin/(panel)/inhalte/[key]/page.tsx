import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/session';
import { CONTENT, getContentForEdit, type ContentKey } from '@/lib/content';
import type { GroupDef } from '@/lib/content/types';
import { resolveMediaUrl } from '@/lib/media-url';
import { db } from '@/lib/db';
import { Badge, Flash, Notice, PageHeader } from '@/components/admin/ui';
import { ContentEditor } from '@/components/admin/cms/ContentEditor';
import type { MediaPreview } from '@/components/admin/cms/MediaPicker';
import { saveContentAction } from '../actions';

export const metadata = { title: 'Inhalte bearbeiten' };

export default async function EditContent({ params, searchParams }: { params: Promise<{ key: string }>; searchParams: Promise<{ ok?: string; fehler?: string; r?: string }> }) {
  await requireUser();
  const { key: rawKey } = await params;
  const key = decodeURIComponent(rawKey);
  if (!(key in CONTENT)) notFound();
  const group = CONTENT[key as ContentKey] as GroupDef;
  const sp = await searchParams;
  const data = await getContentForEdit(key as ContentKey);

  // Vorschaubilder für bereits gewählte Medien
  const previews: Record<string, MediaPreview> = {};
  for (const [k, f] of Object.entries(group.fields)) {
    if (f.type !== 'image') continue;
    const ref = String(data.values[k] ?? '');
    if (ref.startsWith('m:')) {
      const media = await db.media.findUnique({ where: { id: ref.slice(2) } });
      const url = await resolveMediaUrl(ref, 480);
      if (url) previews[ref] = { url, alt: media?.alt ?? '' };
    } else if (ref) previews[ref] = { url: ref, alt: '' };
  }

  return (
    <>
      <PageHeader
        title={group.label}
        back={{ href: '/admin/inhalte', label: 'Alle Inhalte' }}
        description={group.description}
        actions={
          <>
            {data.hasDraft && <Badge tone="gold">Entwurf</Badge>}
            {data.isPublished && <Badge tone="dark">Veröffentlicht</Badge>}
            {group.path && (
              <>
                <Link href={`/api/preview/enable?path=${encodeURIComponent(group.path)}`} target="_blank" className="btn btn-outline btn-sm">
                  Vorschau (Entwurf)
                </Link>
                <Link href={group.path} target="_blank" className="btn btn-outline btn-sm">
                  Live ansehen
                </Link>
              </>
            )}
          </>
        }
      />
      <Flash ok={sp.ok} error={sp.fehler} />
      {data.hasDraft && (
        <Notice tone="warn">
          Es gibt einen gespeicherten Entwurf, der noch nicht veröffentlicht ist. Besucher sehen weiterhin die veröffentlichte Fassung.
        </Notice>
      )}
      <ContentEditor
        key={sp.r ?? 'init'}
        groupKey={key}
        fields={group.fields}
        initial={data.values}
        previews={previews}
        hasDraft={data.hasDraft}
        isPublished={data.isPublished}
        action={saveContentAction}
      />
    </>
  );
}
