import { describe, expect, it } from 'vitest';
import { buildSitemapEntries } from '@/lib/sitemap-logic';
import { AREAS } from '../../prisma/seed-data/areas';
import { CONTENT } from '@/lib/content/registry';
import { defaultsOf, type GroupDef } from '@/lib/content/types';

describe('Sitemap-Auswahl', () => {
  const base = 'https://www.beispiel.de';
  const pages = [
    { path: '/', noindex: false },
    { path: '/leistungen', noindex: false, lastModified: new Date('2026-01-02') },
    { path: '/versteckt', noindex: true },
    { path: '/admin', noindex: false },
    { path: '/api/inquiries', noindex: false },
    { path: '/leistungen', noindex: false }, // Duplikat
  ];

  it('nimmt nur indexierbare öffentliche Seiten auf und dedupliziert', () => {
    const urls = buildSitemapEntries(base, pages, []).map((e) => e.url);
    expect(urls).toContain('https://www.beispiel.de/');
    expect(urls.filter((u) => u.endsWith('/leistungen'))).toHaveLength(1);
    expect(urls.some((u) => u.includes('/versteckt'))).toBe(false);
    expect(urls.some((u) => u.includes('/admin'))).toBe(false);
    expect(urls.some((u) => u.includes('/api'))).toBe(false);
  });

  it('übernimmt lastModified und fügt Rechtstexte hinzu', () => {
    const entries = buildSitemapEntries(base, pages, []);
    expect(entries.find((e) => e.url.endsWith('/leistungen'))?.lastModified).toEqual(new Date('2026-01-02'));
    expect(entries.some((e) => e.url.endsWith('/impressum'))).toBe(true);
    expect(entries.some((e) => e.url.endsWith('/datenschutz'))).toBe(true);
  });

  it('schließt Rechtstexte aus, wenn sie auf noindex stehen', () => {
    const entries = buildSitemapEntries(base, [{ path: '/impressum', noindex: true }], []);
    expect(entries.some((e) => e.url.endsWith('/impressum'))).toBe(false);
  });

  it('nimmt lokale Landingpages nur für übergebene Gebiete auf', () => {
    const entries = buildSitemapEntries(base, [], [{ slug: 'achern' }, { slug: 'offenburg' }]);
    const urls = entries.map((e) => e.url);
    expect(urls).toContain('https://www.beispiel.de/einsatzgebiet/achern');
    expect(urls).toContain('https://www.beispiel.de/einsatzgebiet/offenburg');
    expect(urls.some((u) => u.includes('stuttgart'))).toBe(false);
  });
});

describe('Ortstexte der Einsatzgebiete', () => {
  const cities = AREAS.filter((a) => a.body);

  it('ist für alle neun vorbereiteten Gebiete vorhanden', () => {
    expect(cities.map((a) => a.slug).sort()).toEqual(
      ['achern', 'baden-baden', 'buehl', 'karlsruhe', 'lauf', 'offenburg', 'ortenaukreis', 'rastatt', 'stuttgart'].sort(),
    );
  });

  it('hält Längen-Limits ein', () => {
    for (const a of cities) {
      expect(a.intro!.length, `${a.slug} intro`).toBeGreaterThanOrEqual(160);
      expect(a.body!.length, `${a.slug} body`).toBeGreaterThanOrEqual(700);
      expect(a.seoTitle!.length, `${a.slug} seoTitle`).toBeLessThanOrEqual(60);
      expect(a.seoDescription!.length, `${a.slug} seoDescription`).toBeLessThanOrEqual(160);
      expect(a.headline, `${a.slug} headline`).toBeTruthy();
    }
  });

  it('enthält Zwischenüberschriften im Textformat', () => {
    for (const a of cities) expect(a.body!.match(/^## /gm)?.length ?? 0, a.slug).toBeGreaterThanOrEqual(2);
  });

  it('verwendet keine identischen Texte (bodies, intros, SEO-Titel unterscheiden sich)', () => {
    for (const field of ['body', 'intro', 'seoTitle', 'seoDescription', 'headline'] as const) {
      const values = cities.map((a) => a[field]);
      expect(new Set(values).size, field).toBe(values.length);
    }
    // Absätze dürfen nicht zwischen Gebieten kopiert sein
    const paragraphs = cities.flatMap((a) => a.body!.split(/\n{2,}/).filter((p) => !p.startsWith('## ')).map((p) => ({ slug: a.slug, p })));
    const seen = new Map<string, string>();
    for (const { slug, p } of paragraphs) {
      expect(seen.has(p) ? `${slug} dupliziert ${seen.get(p)}` : 'ok').toBe('ok');
      seen.set(p, slug);
    }
  });

  it('macht keine Zahlen-, Prozent-, Preis- oder Zeitbehauptungen', () => {
    const forbidden = /\d|%|€|euro|prozent|stunden|minuten|garantie|zertifiziert|innerhalb von/i;
    for (const a of cities) {
      for (const field of [a.headline, a.intro, a.body, a.seoTitle, a.seoDescription]) {
        expect(field, a.slug).not.toMatch(forbidden);
      }
    }
  });

  it('lässt alle Städte unbestätigt und ohne Landingpage (nur Baden-Württemberg bestätigt)', () => {
    const confirmed = AREAS.filter((a) => a.confirmed).map((a) => a.slug);
    expect(confirmed).toEqual(['baden-wuerttemberg']);
    expect(AREAS.some((a) => a.landingEnabled)).toBe(false);
  });
});

describe('Seiteninhalte (Registry)', () => {
  const pageKeys = Object.keys(CONTENT).filter((k) => k.startsWith('page.') && (CONTENT[k as keyof typeof CONTENT] as { path?: string }).path);

  it('deckt alle geforderten Unterseiten ab', () => {
    const paths = pageKeys.map((k) => (CONTENT[k as keyof typeof CONTENT] as { path?: string }).path);
    for (const p of [
      '/leistungen', '/altspeiseoel-ankauf', '/frittieroel-abholung', '/pflanzliche-fette', '/altspeiseoel-verkaufen', '/gastronomie',
      '/restaurants', '/hotels', '/imbisse', '/grosskuechen', '/so-funktionierts', '/einsatzgebiet', '/nachhaltigkeit', '/ueber-uns', '/faq', '/kontakt',
    ]) {
      expect(paths, p).toContain(p);
    }
  });

  it('hat für jede Seite einzigartige SEO-Titel und -Beschreibungen in sinnvoller Länge', () => {
    const titles = new Set<string>();
    const descs = new Set<string>();
    for (const k of pageKeys) {
      const d = defaultsOf(CONTENT[k as keyof typeof CONTENT] as GroupDef) as { metaTitle: string; metaDescription: string };
      expect(d.metaTitle.length, `${k} Titel`).toBeLessThanOrEqual(70);
      expect(d.metaDescription.length, `${k} Beschreibung`).toBeLessThanOrEqual(175);
      expect(d.metaDescription.length, `${k} Beschreibung`).toBeGreaterThanOrEqual(80);
      titles.add(d.metaTitle);
      descs.add(d.metaDescription);
    }
    expect(titles.size).toBe(pageKeys.length);
    expect(descs.size).toBe(pageKeys.length);
  });

  it('enthält keine verbotenen Behauptungen in den Standardtexten', () => {
    const forbidden = /\d+\s?(%|prozent|€|euro|tonnen|jahre)|zertifiziert|garantiert|24\s?stunden|innerhalb von|bundesweit|marktführer|tüv|iso\s?\d/i;
    for (const k of pageKeys) {
      const json = JSON.stringify(defaultsOf(CONTENT[k as keyof typeof CONTENT] as GroupDef));
      expect(json, k).not.toMatch(forbidden);
    }
  });
});
