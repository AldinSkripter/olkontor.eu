import { describe, expect, it } from 'vitest';
import { findRedirectLoop, normalizeFromPath, normalizeToPath } from '@/lib/services/redirects';

describe('normalizeFromPath', () => {
  it('ergänzt führenden Schrägstrich, entfernt abschließenden, reduziert Doppelte', () => {
    expect(normalizeFromPath('alt-seite/')).toEqual({ ok: true, value: '/alt-seite' });
    expect(normalizeFromPath('//a//b///')).toEqual({ ok: true, value: '/a/b' });
    expect(normalizeFromPath(' /Leistungen/Alt ')).toEqual({ ok: true, value: '/Leistungen/Alt' });
  });
  it('übernimmt nur den Pfad einer vollständigen URL', () => {
    expect(normalizeFromPath('https://example.de/alt?x=1')).toMatchObject({ ok: false });
    expect(normalizeFromPath('https://example.de/alt')).toEqual({ ok: true, value: '/alt' });
  });
  it('lehnt Query, Anker, Startseite, reservierte und unzulässige Pfade ab', () => {
    for (const bad of ['/a?b=1', '/a#x', '/', '', '/admin', '/admin/login', '/api/x', '/_next/x', '/media/a', '/a b', '/<script>']) {
      expect(normalizeFromPath(bad).ok).toBe(false);
    }
  });
});

describe('normalizeToPath', () => {
  it('erlaubt interne Pfade und https', () => {
    expect(normalizeToPath('/leistungen?x=1')).toEqual({ ok: true, value: '/leistungen?x=1' });
    expect(normalizeToPath('leistungen')).toEqual({ ok: true, value: '/leistungen' });
    expect(normalizeToPath('https://beispiel.de/seite')).toMatchObject({ ok: true });
  });
  it('lehnt gefährliche Ziele ab', () => {
    for (const bad of ['javascript:alert(1)', 'http://beispiel.de', '//evil.com', 'data:text/html,x', 'https://user:pw@x.de', '']) {
      expect(normalizeToPath(bad).ok).toBe(false);
    }
  });
});

describe('findRedirectLoop', () => {
  it('erkennt Selbstweiterleitung', () => {
    expect(findRedirectLoop('/a', '/a', new Map())).toMatch(/identisch/);
    expect(findRedirectLoop('/a', '/a/?x=1', new Map())).toMatch(/identisch/);
  });
  it('erkennt Schleifen über mehrere Schritte', () => {
    const existing = new Map([['/b', '/c'], ['/c', '/a']]);
    expect(findRedirectLoop('/a', '/b', existing)).toMatch(/Schleife/);
  });
  it('erlaubt Ketten ohne Schleife und externe Ziele', () => {
    expect(findRedirectLoop('/a', '/b', new Map([['/b', '/c']]))).toBeNull();
    expect(findRedirectLoop('/a', 'https://extern.de/x', new Map())).toBeNull();
  });
  it('begrenzt die Kettenlänge', () => {
    const chain = new Map<string, string>();
    for (let i = 0; i < 20; i++) chain.set(`/p${i}`, `/p${i + 1}`);
    expect(findRedirectLoop('/start', '/p0', chain)).toMatch(/zu lang/);
  });
});
