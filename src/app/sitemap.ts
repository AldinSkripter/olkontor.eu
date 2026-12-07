import type { MetadataRoute } from 'next';
import { db } from '@/lib/db';
import { CONTENT, getContent } from '@/lib/content';
import { CONTENT_KEYS } from '@/lib/content/registry';
import { getLandingAreas } from '@/lib/data/public';
import { getBaseUrl } from '@/lib/seo';
import { buildSitemapEntries, type SitemapPage } from '@/lib/sitemap-logic';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = await getBaseUrl();
  const entries = await db.contentEntry.findMany({ select: { key: true, publishedAt: true } });
  const published = new Map(entries.map((e) => [e.key, e.publishedAt]));

  const pages: SitemapPage[] = [{ path: '/fahrzeughandel' }];
  for (const key of CONTENT_KEYS) {
    const def = CONTENT[key] as { path?: string };
    if (!def.path) continue;
    const values = (await getContent(key)) as { noindex?: boolean };
    pages.push({ path: def.path, noindex: values.noindex === true, lastModified: published.get(key) });
  }
  const areas = (await getLandingAreas()).map((a) => ({ slug: a.slug, updatedAt: a.updatedAt }));
  return buildSitemapEntries(base, pages, areas);
}
