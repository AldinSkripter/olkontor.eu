import { mkdirSync, writeFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { renderOfferPdf, type OfferPdfData } from '@/lib/pdf/offer';
import { sanitizeForWinAnsi, wrapText } from '@/lib/pdf/wrap';

// Reine Renderlogik testen – ohne Datenbankzugriff
vi.mock('@/lib/services/offers', () => ({ loadOfferDoc: vi.fn() }));

const measure = (s: string) => s.length * 5; // 5 pt pro Zeichen

describe('wrapText', () => {
  it('bricht an Wortgrenzen um und respektiert Absätze', () => {
    const lines = wrapText('eins zwei drei vier\n\nfünf', 60, measure);
    expect(lines).toEqual(['eins zwei', 'drei vier', '', 'fünf']);
  });

  it('trennt zu lange Wörter hart', () => {
    const lines = wrapText('Donaudampfschifffahrtsgesellschaft', 50, measure);
    expect(lines.every((l) => measure(l) <= 50)).toBe(true);
    expect(lines.join('')).toBe('Donaudampfschifffahrtsgesellschaft');
  });

  it('behandelt leeren Text und Windows-Zeilenumbrüche', () => {
    expect(wrapText('', 100, measure)).toEqual(['']);
    expect(wrapText('a\r\nb', 100, measure)).toEqual(['a', 'b']);
  });

  it('verliert keine Wörter bei Mehrfach-Leerzeichen', () => {
    expect(wrapText('a    b', 100, measure)).toEqual(['a b']);
  });
});

describe('sanitizeForWinAnsi', () => {
  const supported = new Set([...'abc äöüß€–'].map((c) => c.codePointAt(0)!));
  it('behält Umlaute, ersetzt nicht unterstützte Zeichen', () => {
    expect(sanitizeForWinAnsi('äöüß € –', supported)).toBe('äöüß € –');
    expect(sanitizeForWinAnsi('a→b', new Set([...'ab-> '].map((c) => c.codePointAt(0)!)))).toBe('a->b');
    expect(sanitizeForWinAnsi('a😀b', supported)).toBe('a?b');
  });
});

function fakeData(over: { conditions?: string; ready?: boolean; smallBusiness?: boolean; documentNote?: string } = {}): OfferPdfData {
  const ready = over.ready ?? true;
  return {
    offer: {
      id: 'o1',
      offerNumber: 'ANG-2026-0001',
      customerId: 'c1',
      offerDate: new Date('2026-12-04T10:00:00Z'),
      validUntil: new Date('2027-01-03T11:00:00Z'),
      oilType: 'Gebrauchtes Frittieröl (Sonnenblume/Raps)',
      estimatedQuantity: 'ca. 150 Liter pro Monat',
      conditions: over.conditions ?? '- Ankaufspreis nach Vereinbarung: größer, schöner, äöüß\n- Abrechnung nach tatsächlich abgeholter Menge',
      pickupAgreement: 'Abholung nach telefonischer Terminabsprache.',
      additionalTerms: 'Dieses Angebot ist freibleibend. Änderungen bedürfen der Textform.',
      notes: 'intern',
      status: 'ENTWURF',
      displayStatus: 'ENTWURF',
    },
    customer: { companyName: 'Gasthaus Zum Löwen GmbH', contactPerson: 'Frau Müller', street: 'Hauptstraße 12', postalCode: '77855', city: 'Achern', customerNumber: 'K-00001' },
    company: {
      name: 'Öl-Kontor', street: 'Steinmauerweg 8', postalCode: '77886', city: 'Lauf', country: 'Deutschland', phone: '+49 160 8140656', phoneHref: 'tel:+491608140656',
      email: 'info@beispiel.de', tagline: '', siteUrl: 'https://www.beispiel.de', offerIsFree: false, openingHours: '', visitable: false, ownerName: 'Max Mustermann', legalForm: 'Einzelunternehmen',
      vatId: 'DE123456789', taxNumber: '01233/00497', documentNote: over.documentNote ?? 'Verkauf erfolgt ins Ausland', smallBusiness: over.smallBusiness ?? false, registerCourt: '', registerNumber: '', responsiblePerson: '', permits: '', hostingProvider: '', googleBusinessUrl: '',
      serviceAreaOnly: true, mapsEnabled: false, mapsEmbedUrl: '', googleVerification: '', bingVerification: '',
    },
    readiness: { ready, missing: ready ? [] : ['Name des Inhabers'] },
  } as unknown as OfferPdfData;
}

describe('renderOfferPdf', () => {
  it('erzeugt ein gültiges einseitiges PDF mit Umlauten und liefert lesbaren Text', async () => {
    const buf = await renderOfferPdf(fakeData());
    mkdirSync('.shots', { recursive: true });
    writeFileSync('.shots/test-offer.pdf', buf);
    const doc = await PDFDocument.load(buf);
    expect(doc.getPageCount()).toBe(1);
    expect(doc.getTitle()).toBe('Angebot ANG-2026-0001');

    const mupdf = await import('mupdf');
    const md = mupdf.Document.openDocument(buf, 'application/pdf');
    const text = md.loadPage(0).toStructuredText('preserve-whitespace').asText();
    expect(text).toContain('Gasthaus Zum Löwen GmbH');
    expect(text).toContain('Hauptstraße 12');
    expect(text).toContain('Ankaufskonditionen');
    expect(text).toContain('äöüß');
    expect(text).toContain('Seite 1 von 1');
    expect(text).toContain('USt-IdNr.: DE123456789');
    expect(text).toContain('Steuernummer: 01233/00497');
    expect(text).toContain('Inhaber/in: Max Mustermann');
    expect(text).toContain('Hinweis:');
    expect(text).toContain('Verkauf erfolgt ins Ausland');
    expect(text).not.toContain('ENTWURF');
    const png = md.loadPage(0).toPixmap(mupdf.Matrix.scale(1.6, 1.6), mupdf.ColorSpace.DeviceRGB, false).asPNG();
    writeFileSync('.shots/test-offer.png', png);
  });

  it('bricht langen Text auf mehrere Seiten um, jede Seite mit Fußzeile und Seitenzahl', async () => {
    const long = Array.from({ length: 120 }, (_, i) => `- Punkt ${i + 1}: Dies ist eine ausführliche Bedingung mit längerem Text, damit der Zeilenumbruch greift und mehrere Seiten entstehen.`).join('\n');
    const buf = await renderOfferPdf(fakeData({ conditions: long }));
    const doc = await PDFDocument.load(buf);
    expect(doc.getPageCount()).toBeGreaterThan(2);
    const mupdf = await import('mupdf');
    const md = mupdf.Document.openDocument(buf, 'application/pdf');
    const n = md.countPages();
    for (let i = 0; i < n; i++) {
      expect(md.loadPage(i).toStructuredText('preserve-whitespace').asText()).toContain(`Seite ${i + 1} von ${n}`);
    }
    mkdirSync('.shots', { recursive: true });
    writeFileSync('.shots/test-offer-long.png', md.loadPage(1).toPixmap(mupdf.Matrix.scale(1.2, 1.2), mupdf.ColorSpace.DeviceRGB, false).asPNG());
  });

  it('sperrt die Erzeugung für Kunden bei unvollständigen Firmendaten, erlaubt Vorschau mit Wasserzeichen', async () => {
    await expect(renderOfferPdf(fakeData({ ready: false }))).rejects.toThrow(/Firmendaten unvollständig/);
    const buf = await renderOfferPdf(fakeData({ ready: false }), { preview: true });
    const mupdf = await import('mupdf');
    const text = mupdf.Document.openDocument(buf, 'application/pdf').loadPage(0).toStructuredText('preserve-whitespace').asText();
    expect(text).toContain('ENTWURF');
  });

  it('zeigt den Dokumenthinweis nur, wenn er gesetzt ist', async () => {
    const mupdf = await import('mupdf');
    const text = async (note: string) => mupdf.Document.openDocument(await renderOfferPdf(fakeData({ documentNote: note })), 'application/pdf').loadPage(0).toStructuredText('preserve-whitespace').asText();
    expect(await text('Verkauf erfolgt ins Ausland')).toContain('Hinweis:');
    expect(await text('')).not.toContain('Hinweis:');
  });

  it('gibt den Kleinunternehmer-Hinweis nur aus den Einstellungen aus', async () => {
    const mupdf = await import('mupdf');
    const withNote = mupdf.Document.openDocument(await renderOfferPdf(fakeData({ smallBusiness: true })), 'application/pdf').loadPage(0).toStructuredText('preserve-whitespace').asText();
    expect(withNote).toContain('§ 19 UStG');
    const without = mupdf.Document.openDocument(await renderOfferPdf(fakeData()), 'application/pdf').loadPage(0).toStructuredText('preserve-whitespace').asText();
    expect(without).not.toContain('§ 19 UStG');
  });
});
