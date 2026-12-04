import Link from 'next/link';
import { requireUser } from '@/lib/auth/session';
import { CONTENT, contentStatuses } from '@/lib/content';
import type { GroupDef } from '@/lib/content/types';
import { Badge, Card, Flash, PageHeader } from '@/components/admin/ui';

export const metadata = { title: 'Inhalte' };

export default async function ContentIndex({ searchParams }: { searchParams: Promise<{ ok?: string; fehler?: string }> }) {
  await requireUser();
  const sp = await searchParams;
  const status = await contentStatuses();
  const byPage = new Map<string, [string, GroupDef][]>();
  for (const [key, g] of Object.entries(CONTENT) as [string, GroupDef][]) {
    const list = byPage.get(g.page) ?? [];
    list.push([key, g]);
    byPage.set(g.page, list);
  }
  const pages = [...byPage.entries()];
  return (
    <>
      <PageHeader
        title="Inhalte"
        description="Texte, Bilder, Navigation und SEO-Angaben der Website. Änderungen werden zuerst als Entwurf gespeichert und erst nach „Veröffentlichen“ live geschaltet."
      />
      <Flash ok={sp.ok} error={sp.fehler} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {pages.map(([page, groups]) => (
          <Card key={page} title={page} pad={false} className="min-w-0">
            <ul className="divide-y divide-ink-100">
              {groups.map(([key, g]) => {
                const s = status.get(key);
                return (
                  <li key={key}>
                    <Link href={`/admin/inhalte/${encodeURIComponent(key)}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-ivory-50">
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">{g.label}</span>
                        {g.path && <span className="block truncate text-xs text-ink-600">{g.path}</span>}
                      </span>
                      <span className="flex shrink-0 gap-1.5">
                        {s?.hasDraft && <Badge tone="gold">Entwurf</Badge>}
                        {s?.isPublished ? <Badge tone="dark">Veröffentlicht</Badge> : !s?.hasDraft && <Badge>Standard</Badge>}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>
        ))}
      </div>
    </>
  );
}
