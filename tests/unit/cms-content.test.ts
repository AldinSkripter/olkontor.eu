import { describe, expect, it } from 'vitest';
import { CONTENT } from '@/lib/content/registry';
import { defaultsOf, type GroupDef } from '@/lib/content/types';
import { isSafeHref, isSafeImageRef, sanitizeContentValues, seoWarnings, slugify, textSimilarity, validateLanding } from '@/lib/services/cms';

const hero = CONTENT['home.hero'] as GroupDef;
const nav = CONTENT['global.nav'] as GroupDef;

describe('sanitizeContentValues', () => {
  it('übernimmt gültige Werte und verwirft unbekannte Felder', () => {
    const r = sanitizeContentValues(hero, { headline: '  Neu **Gold**  ', unbekannt: 'x', noindex: true });
    expect(r.errors).toEqual({});
    expect(r.values).toEqual({ headline: 'Neu **Gold**', noindex: true });
  });
  it('erzwingt Typen und Längen', () => {
    const r = sanitizeContentValues(hero, { headline: 'a'.repeat(501), noindex: 'ja', subline: 5 });
    expect(Object.keys(r.errors).sort()).toEqual(['headline', 'noindex', 'subline']);
  });
  it('entfernt Steuerzeichen und Zeilenumbrüche in einzeiligen Feldern', () => {
    const r = sanitizeContentValues(hero, { headline: 'A\nB\u0000C' });
    expect(r.values.headline).toBe('A BC');
  });
  it('prüft Link-Ziele in Listen (kein javascript:)', () => {
    const bad = sanitizeContentValues(nav, { items: [{ label: 'X', href: 'javascript:alert(1)' }] });
    expect(bad.errors.items).toMatch(/https/);
    const ok = sanitizeContentValues(nav, { items: [{ label: 'Start', href: '/' }, { label: '', href: '' }] });
    expect(ok.errors).toEqual({});
    expect(ok.values.items).toEqual([{ label: 'Start', href: '/' }]);
  });
  it('lehnt ungültige Bildreferenzen ab', () => {
    const brand = CONTENT['global.brand'] as GroupDef;
    expect(sanitizeContentValues(brand, { logo: '<img src=x onerror=1>' }).errors.logo).toBeTruthy();
    expect(sanitizeContentValues(brand, { logo: 'm:cmabcdefghijklmnopqrstuv' }).errors).toEqual({});
    expect(sanitizeContentValues(brand, { logo: '' }).errors).toEqual({});
  });
  it('Standardwerte der Registry bestehen die eigene Validierung', () => {
    for (const [key, group] of Object.entries(CONTENT)) {
      const r = sanitizeContentValues(group as GroupDef, defaultsOf(group as GroupDef));
      expect(r.errors, key).toEqual({});
    }
  });
});

describe('Link- und Bildprüfung', () => {
  it('isSafeHref', () => {
    for (const ok of ['', '/kontakt', '/a?b=1#c', 'https://beispiel.de', 'mailto:a@b.de', 'tel:+491608140656', '#oben']) expect(isSafeHref(ok), ok).toBe(true);
    for (const bad of ['javascript:alert(1)', '//evil.com', 'http://x.de', 'data:text/html,1', ' /x', 'https://u:p@x.de']) expect(isSafeHref(bad), bad).toBe(false);
  });
  it('isSafeImageRef', () => {
    expect(isSafeImageRef('/brand/og-image.png')).toBe(true);
    expect(isSafeImageRef('//x.de/a.png')).toBe(false);
  });
});

describe('slugify', () => {
  it('wandelt Umlaute und Sonderzeichen um', () => {
    expect(slugify('Bühl')).toBe('buehl');
    expect(slugify('Baden-Baden')).toBe('baden-baden');
    expect(slugify('  Groß & Küchen!  ')).toBe('gross-kuechen');
    expect(slugify('Café Müller')).toBe('cafe-mueller');
  });
});

describe('validateLanding (Doorway-Schutz)', () => {
  const long = (s: string) => `${s} `.repeat(30);
  const base = { name: 'Achern', confirmed: true, landingEnabled: true, intro: long('Achern liegt am Rand des Schwarzwalds und bietet Gastronomie'), body: long('Hier holen wir Altspeiseöl ab nach Terminvereinbarung') };
  it('lässt inaktive Landingpages unberührt', () => {
    expect(validateLanding({ ...base, landingEnabled: false, body: '' }, [])).toBeNull();
  });
  it('verlangt Bestätigung', () => {
    expect(validateLanding({ ...base, confirmed: false }, [])).toMatch(/bestätigt/);
  });
  it('verlangt Mindestlänge und Haupttext', () => {
    expect(validateLanding({ ...base, intro: 'Kurz', body: 'Auch kurz' }, [])).toMatch(/zu kurz/);
    expect(validateLanding({ ...base, body: '' }, [])).toMatch(/Haupttext/);
  });
  it('erkennt identische und sehr ähnliche Texte', () => {
    expect(validateLanding(base, [{ name: 'Bühl', intro: base.intro, body: base.body }])).toMatch(/identisch/);
    const similar = { name: 'Bühl', intro: base.intro, body: base.body + ' Zusatz' };
    expect(validateLanding({ ...base, body: base.body + ' Anderer Schluss' }, [similar])).toMatch(/ähnlich|identisch/);
  });
  it('akzeptiert einzigartigen Inhalt', () => {
    const other = { name: 'Karlsruhe', intro: 'Karlsruhe ist Fächerstadt mit vielen Restaurants rund um den Marktplatz, den Campus und die Südstadt. '.repeat(3), body: 'Wir stimmen Abholtermine in der Innenstadt mit Lieferzeiten der Küchen ab und planen die Wege so, dass der Betrieb nicht gestört wird. '.repeat(3) };
    expect(validateLanding(base, [other])).toBeNull();
  });
});

describe('textSimilarity / seoWarnings', () => {
  it('Ähnlichkeit 1 bei gleichem Text, 0 bei verschiedenem', () => {
    expect(textSimilarity('eins zwei drei vier fünf sechs', 'eins zwei drei vier fünf sechs')).toBe(1);
    expect(textSimilarity('eins zwei drei vier fünf sechs', 'a b c d e f g')).toBe(0);
  });
  it('seoWarnings', () => {
    expect(seoWarnings('', '')).toHaveLength(2);
    expect(seoWarnings('Ein ordentlicher Titel für die Seite', 'x'.repeat(120))).toEqual([]);
    expect(seoWarnings('x'.repeat(70), 'x'.repeat(120))).toHaveLength(1);
  });
});
