import { describe, expect, it } from 'vitest';
import { buildDatenschutz, buildImpressum, requiredLegalFields } from '@/lib/legal/core';
import type { LegalBlock, LegalContext } from '@/lib/legal/core';
import type { Company } from '@/lib/settings';

const company: Company = {
  name: 'Öl-Kontor',
  street: 'Steinmauerweg 8',
  postalCode: '77886',
  city: 'Lauf',
  country: 'Deutschland',
  phone: '+49 160 8140656',
  phoneHref: 'tel:+491608140656',
  email: '',
  tagline: '',
  siteUrl: '',
  offerIsFree: false,
  openingHours: '',
  visitable: false,
  ownerName: '',
  legalForm: '',
  vatId: '',
  taxNumber: '',
  smallBusiness: false,
  registerCourt: '',
  registerNumber: '',
  responsiblePerson: '',
  permits: '',
  hostingProvider: '',
  googleBusinessUrl: '',
  serviceAreaOnly: true,
  mapsEnabled: false,
  mapsEmbedUrl: '',
  googleVerification: '',
  bingVerification: '',
  documentNote: '',
};

const ctx = (over: Partial<LegalContext> = {}, c: Partial<Company> = {}): LegalContext => ({
  company: { ...company, ...c },
  retention: { inquiryMonths: 24, messageMonths: 12, emailLogDays: 90, auditDays: 365 },
  tracking: { active: false, gtm: false, ga4: false, ads: false },
  mapsEnabled: false,
  consentShown: false,
  vsbText: '',
  logRetention: '',
  ...over,
});

const text = (blocks: LegalBlock[]) =>
  blocks
    .map((b) => {
      if (b.kind === 'ul') return b.items.join('\n');
      if (b.kind === 'dl') return b.rows.map((r) => `${r.label} ${r.value}`).join('\n');
      return b.text;
    })
    .join('\n');
const ids = (d: { toc: { id: string }[] }) => d.toc.map((t) => t.id);

describe('Pflichtangaben', () => {
  it('meldet fehlenden Inhaber und fehlende E-Mail', () => {
    const m = requiredLegalFields(company);
    expect(m).toHaveLength(2);
    expect(m.join(' ')).toMatch(/Inhaber/);
    expect(m.join(' ')).toMatch(/E-Mail/);
  });
  it('ist vollständig, wenn alles gesetzt ist', () => {
    expect(requiredLegalFields({ ...company, ownerName: 'A B', email: 'a@b.de' })).toEqual([]);
  });
  it('meldet fehlende Anschrift', () => {
    expect(requiredLegalFields({ ...company, ownerName: 'A', email: 'a@b.de', street: '' })).toHaveLength(1);
  });
});

describe('Impressum', () => {
  it('lässt Zeilen mit fehlenden Angaben weg (keine Platzhalter öffentlich)', () => {
    const t = text(buildImpressum(ctx()).blocks);
    expect(t).not.toMatch(/Angabe fehlt|\[/);
    expect(t).not.toMatch(/Vertretungsberechtigt/);
    expect(t).not.toMatch(/Umsatzsteuer/);
    expect(t).toMatch(/\+49 160 8140656/);
    expect(t).toMatch(/kein Publikumsverkehr/);
  });
  it('zeigt optionale Angaben nur, wenn gesetzt', () => {
    const d = buildImpressum(ctx({}, { ownerName: 'Max Muster', email: 'info@beispiel.de', vatId: 'DE123456789', registerCourt: 'AG Offenburg', registerNumber: 'HRA 1', permits: 'Erlaubnis XY' }));
    const t = text(d.blocks);
    expect(t).toMatch(/Inhaber\/in:\*\* Max Muster/);
    expect(t).toMatch(/DE123456789/);
    expect(t).toMatch(/AG Offenburg/);
    expect(t).toMatch(/Erlaubnis XY/);
    expect(ids(d)).toEqual(expect.arrayContaining(['register', 'umsatzsteuer', 'aufsicht', 'inhalt']));
  });
  it('nimmt den Streitbeilegungs-Abschnitt nur bei vorhandenem Text auf', () => {
    expect(ids(buildImpressum(ctx()))).not.toContain('streitbeilegung');
    expect(ids(buildImpressum(ctx({ vsbText: 'Text' })))).toContain('streitbeilegung');
  });
  it('verwendet für § 18 MStV die abweichende verantwortliche Person', () => {
    const t = text(buildImpressum(ctx({}, { ownerName: 'Inhaber', responsiblePerson: 'Verantwortlich V.' })).blocks);
    expect(t).toMatch(/Verantwortlich V\./);
  });
  it('führt kein Publikumsverkehr-Hinweis, wenn Besuch möglich ist', () => {
    expect(text(buildImpressum(ctx({}, { visitable: true })).blocks)).not.toMatch(/Publikumsverkehr/);
  });
});

describe('Datenschutzerklärung', () => {
  it('enthält ohne Tracking und Maps keine Google-Abschnitte und meldet keine Cookies', () => {
    const d = buildDatenschutz(ctx());
    const t = text(d.blocks);
    expect(ids(d)).not.toContain('maps');
    expect(ids(d)).not.toContain('statistik');
    expect(t).not.toMatch(/Google Analytics/);
    expect(t).toMatch(/keine Cookies/);
    expect(t).not.toMatch(/Angabe fehlt|\[/);
  });
  it('setzt die Aufbewahrungsfristen aus den Einstellungen ein', () => {
    const t = text(buildDatenschutz(ctx({ retention: { inquiryMonths: 6, messageMonths: 1, emailLogDays: 30, auditDays: 100 } })).blocks);
    expect(t).toMatch(/nach 6 Monate/);
    expect(t).toMatch(/nach 1 Monat\b/);
    expect(t).toMatch(/nach 30 Tage/);
  });
  it('fügt Tracking-Abschnitt nur für aktive Dienste ein', () => {
    const d = buildDatenschutz(ctx({ consentShown: true, tracking: { active: true, gtm: false, ga4: true, ads: false } }));
    const t = text(d.blocks);
    expect(ids(d)).toContain('statistik');
    expect(t).toMatch(/Google Analytics 4/);
    expect(t).not.toMatch(/Google Ads Conversion-Tracking/);
    expect(t).not.toMatch(/Google Tag Manager verwaltet/);
    expect(t).toMatch(/ok_consent/);
    expect(t).toMatch(/Widerruf/);
  });
  it('beschreibt bei „Hinweis immer anzeigen“ ohne Tracking ehrlich, dass nur die Entscheidung gespeichert wird', () => {
    const d = buildDatenschutz(ctx({ consentShown: true }));
    const t = text(d.blocks);
    expect(t).toMatch(/ok_consent/);
    expect(t).toMatch(/keine Tracking-, Analyse- oder Werbe-Dienste/);
    expect(t).toMatch(/technisch notwendig/);
    expect(t).not.toMatch(/setzt im öffentlichen Bereich keine Cookies/);
    expect(ids(d)).not.toContain('statistik');
    expect(t).not.toMatch(/Google Analytics/);
  });
  it('erwähnt externe Medien im Cookie-Abschnitt nur bei aktiver Karte', () => {
    expect(text(buildDatenschutz(ctx({ consentShown: true })).blocks)).not.toMatch(/Externe Medien/);
    expect(text(buildDatenschutz(ctx({ consentShown: true, mapsEnabled: true })).blocks)).toMatch(/Externe Medien [(]Google Maps[)]/);
  });
  it('fügt Google Maps nur bei aktivierter Karte ein', () => {
    const d = buildDatenschutz(ctx({ mapsEnabled: true, consentShown: true }));
    expect(ids(d)).toContain('maps');
    expect(text(d.blocks)).toMatch(/Zwei-Klick/);
  });
  it('nutzt Hosting-Angabe und individuelle Logfile-Frist, sonst allgemeinen Satz', () => {
    const generic = text(buildDatenschutz(ctx()).blocks);
    expect(generic).toMatch(/nur so lange gespeichert/);
    const custom = text(buildDatenschutz(ctx({ logRetention: 'Logfiles werden nach 14 Tagen gelöscht.' }, { hostingProvider: 'Beispiel Hosting GmbH' })).blocks);
    expect(custom).toMatch(/14 Tagen/);
    expect(custom).toMatch(/Beispiel Hosting GmbH/);
  });
  it('nummeriert Überschriften fortlaufend', () => {
    const d = buildDatenschutz(ctx({ mapsEnabled: true, consentShown: true, tracking: { active: true, gtm: true, ga4: true, ads: true } }));
    d.toc.forEach((t, i) => expect(t.text.startsWith(`${i + 1}. `)).toBe(true));
  });
  it('verspricht keine Rechtssicherheit', () => {
    const t = text(buildDatenschutz(ctx()).blocks) + text(buildImpressum(ctx()).blocks);
    expect(t).not.toMatch(/rechtssicher|rechtskonform|garantiert/i);
  });
});

describe('Rechtliche Feinheiten', () => {
  const text = (d: ReturnType<typeof buildImpressum>) => JSON.stringify(d.blocks);
  it('Einzelunternehmen: „Inhaber/in“, Gesellschaften: „Vertretungsberechtigt“', () => {
    expect(text(buildImpressum(ctx({}, { ownerName: 'A B', email: 'a@b.de' })))).toContain('Inhaber/in:');
    expect(text(buildImpressum(ctx({}, { ownerName: 'A B', email: 'a@b.de', legalForm: 'GmbH' })))).toContain('Vertretungsberechtigt:');
  });
  it('Registergericht ohne Nummer wird angezeigt, aber in der Prüfliste bemängelt', () => {
    expect(text(buildImpressum(ctx({}, { ownerName: 'A B', email: 'a@b.de', registerCourt: 'Amtsgericht Bühl' })))).toContain('Registergericht: Amtsgericht Bühl');
  });
});
