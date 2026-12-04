import type { MetadataRoute } from 'next';

export type SitemapPage = { path: string; noindex?: boolean; lastModified?: Date | null };
export type SitemapArea = { slug: string; updatedAt?: Date | null };

const NEVER = /^\/(admin|api|media|_next)(\/|$)/;
const EXTRA_STATIC = ['/impressum', '/datenschutz'];
const HIGH = new Set(['/', '/altspeiseoel-verkaufen', '/angebot-anfordern', '/leistungen']);

/**
 * Wählt die Sitemap-Einträge aus: nur indexierbare, öffentliche Seiten (kein /admin, /api), dedupliziert,
 * lokale Landingpages nur für übergebene (bestätigte und aktivierte) Gebiete.
 */
export function buildSitemapEntries(base: string, pages: SitemapPage[], areas: SitemapArea[]): MetadataRoute.Sitemap {
  const seen = new Set<string>();
  const out: MetadataRoute.Sitemap = [];
  const add = (path: string, lastModified: Date | null | undefined, priority: number) => {
    if (NEVER.test(path) || seen.has(path)) return;
    seen.add(path);
    out.push({
      url: new URL(path, base).toString(),
      ...(lastModified ? { lastModified } : {}),
      changeFrequency: 'monthly',
      priority,
    });
  };
  for (const p of pages) {
    if (p.noindex || !p.path) continue;
    add(p.path, p.lastModified, HIGH.has(p.path) ? 0.9 : p.path === '/impressum' || p.path === '/datenschutz' ? 0.2 : 0.7);
  }
  for (const path of EXTRA_STATIC) {
    // Rechtstexte nur aufnehmen, wenn sie nicht ausdrücklich per noindex ausgeschlossen wurden
    if (!pages.some((p) => p.path === path && p.noindex)) add(path, null, 0.2);
  }
  for (const a of areas) add(`/einsatzgebiet/${a.slug}`, a.updatedAt, 0.6);
  return out;
}
