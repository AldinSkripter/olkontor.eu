import 'server-only';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { PDFDocument, StandardFonts, degrees, rgb, type PDFFont, type PDFImage, type PDFPage } from 'pdf-lib';
import { loadOfferDoc } from '@/lib/services/offers';
import { taxNotes } from '@/lib/services/offers-logic';
import { formatDate } from '@/lib/services/pickups-logic';
import { sanitizeForWinAnsi, wrapText } from './wrap';

const W = 595.28;
const H = 841.89;
const MX = 56;
const CW = W - MX * 2;
const FOOTER_TOP = 70; // Inhalt endet oberhalb dieser Höhe
const BAND_H = 78;

const hex = (h: string) => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
const C = { ink: hex('#191919'), anthracite: hex('#292929'), gold: hex('#D4A017'), muted: hex('#66635D'), line: hex('#D9D2C0'), ivory: hex('#FAF7EF'), red: hex('#B42318') };

type Fonts = { regular: PDFFont; bold: PDFFont };

class Writer {
  page!: PDFPage;
  y = 0;
  pages: PDFPage[] = [];
  private supportedRegular: Set<number>;
  private supportedBold: Set<number>;

  constructor(
    readonly doc: PDFDocument,
    readonly f: Fonts,
    readonly logo: PDFImage,
    readonly header: { company: string; offerNumber: string },
    readonly watermark: boolean,
  ) {
    this.supportedRegular = new Set(f.regular.getCharacterSet());
    this.supportedBold = new Set(f.bold.getCharacterSet());
  }

  san(s: string, bold = false) {
    return sanitizeForWinAnsi(s, bold ? this.supportedBold : this.supportedRegular);
  }

  newPage(first: boolean) {
    this.page = this.doc.addPage([W, H]);
    this.pages.push(this.page);
    const p = this.page;
    if (first) {
      p.drawRectangle({ x: 0, y: H - BAND_H, width: W, height: BAND_H, color: C.anthracite });
      p.drawRectangle({ x: 0, y: H - BAND_H - 3, width: W, height: 3, color: C.gold });
      const lh = 36;
      const lw = (this.logo.width / this.logo.height) * lh;
      p.drawImage(this.logo, { x: MX, y: H - BAND_H + (BAND_H - lh) / 2, width: lw, height: lh });
      this.y = H - BAND_H - 40;
    } else {
      p.drawRectangle({ x: 0, y: H - 34, width: W, height: 34, color: C.anthracite });
      p.drawRectangle({ x: 0, y: H - 36, width: W, height: 2, color: C.gold });
      p.drawText(this.san(`${this.header.company}  ·  Angebot ${this.header.offerNumber}`, true), { x: MX, y: H - 22, size: 9, font: this.f.bold, color: C.ivory });
      this.y = H - 64;
    }
    if (this.watermark) {
      p.drawText(this.san('ENTWURF – Firmendaten unvollständig', true), {
        x: 70,
        y: 260,
        size: 40,
        font: this.f.bold,
        color: rgb(0.86, 0.86, 0.86),
        rotate: degrees(38),
        opacity: 0.55,
      });
    }
  }

  ensure(height: number) {
    if (this.y - height < FOOTER_TOP + 10) this.newPage(false);
  }

  width(s: string, size: number, bold = false) {
    return (bold ? this.f.bold : this.f.regular).widthOfTextAtSize(this.san(s, bold), size);
  }

  /** Zeichnet Text mit Umbruch; liefert die neue y-Position. Seitenumbruch zeilenweise. */
  paragraph(text: string, opts: { size?: number; bold?: boolean; color?: ReturnType<typeof rgb>; x?: number; maxWidth?: number; lineHeight?: number; gapAfter?: number } = {}) {
    const size = opts.size ?? 10;
    const x = opts.x ?? MX;
    const maxWidth = opts.maxWidth ?? CW;
    const lh = opts.lineHeight ?? size * 1.45;
    const font = opts.bold ? this.f.bold : this.f.regular;
    const clean = this.san(text, opts.bold);
    const lines = wrapText(clean, maxWidth, (s) => font.widthOfTextAtSize(s, size));
    for (const line of lines) {
      this.ensure(lh);
      if (line) this.page.drawText(line, { x, y: this.y - size, size, font, color: opts.color ?? C.ink });
      this.y -= lh;
    }
    this.y -= opts.gapAfter ?? 0;
  }

  /** Freitext des Admins: Zeilen mit "- " werden als Aufzählung mit hängendem Einzug gesetzt */
  rich(text: string, size = 10) {
    const lh = size * 1.5;
    for (const raw of text.replace(/\r\n?/g, '\n').split('\n')) {
      const m = /^\s*[-•]\s+(.*)$/.exec(raw);
      if (m) {
        const lines = wrapText(this.san(m[1]), CW - 14, (s) => this.f.regular.widthOfTextAtSize(s, size));
        lines.forEach((line, i) => {
          this.ensure(lh);
          if (i === 0) this.page.drawText('•', { x: MX + 2, y: this.y - size, size, font: this.f.regular, color: C.gold });
          this.page.drawText(line, { x: MX + 14, y: this.y - size, size, font: this.f.regular, color: C.ink });
          this.y -= lh;
        });
      } else {
        this.paragraph(raw, { size, lineHeight: lh });
      }
    }
    this.y -= 6;
  }

  heading(title: string) {
    this.ensure(40);
    this.y -= 8;
    this.page.drawRectangle({ x: MX, y: this.y - 10.5, width: 6, height: 6, color: C.gold });
    this.page.drawText(this.san(title, true), { x: MX + 14, y: this.y - 11, size: 11, font: this.f.bold, color: C.ink });
    this.y -= 22;
  }
}

function footer(w: Writer, c: { name: string; street: string; postalCode: string; city: string; phone: string; email: string; siteUrl: string; ownerName: string; legalForm: string; smallBusiness: boolean; vatId: string; taxNumber: string; registerCourt: string; registerNumber: string; documentNote?: string }) {
  const total = w.pages.length;
  const cityLine = [c.postalCode, c.city].filter(Boolean).join(' ');
  const col1 = [c.name, c.street, cityLine].filter(Boolean);
  const col2 = [`Telefon: ${c.phone}`, c.email ? `E-Mail: ${c.email}` : '', c.siteUrl ? c.siteUrl.replace(/^https?:\/\//, '') : ''].filter(Boolean);
  const col3 = [
    c.ownerName ? `Inhaber/in: ${c.ownerName}` : '',
    c.legalForm,
    c.vatId ? `USt-IdNr.: ${c.vatId}` : '',
    c.taxNumber ? `Steuernummer: ${c.taxNumber}` : '',
    c.smallBusiness ? 'Kleinunternehmer gem. § 19 UStG' : '',
    c.registerCourt || c.registerNumber ? [c.registerCourt, c.registerNumber].filter(Boolean).join(' ') : '',
  ].filter(Boolean);
  const colW = CW / 3;
  w.pages.forEach((page, i) => {
    page.drawLine({ start: { x: MX, y: 62 }, end: { x: W - MX, y: 62 }, thickness: 0.7, color: C.line });
    [col1, col2, col3].forEach((lines, ci) => {
      lines.slice(0, 5).forEach((line, li) => {
        page.drawText(w.san(line, ci === 0 && li === 0), { x: MX + ci * colW, y: 50 - li * 9, size: 7.2, font: ci === 0 && li === 0 ? w.f.bold : w.f.regular, color: C.muted });
      });
    });
    const label = w.san(`Seite ${i + 1} von ${total}`);
    page.drawText(label, { x: W - MX - w.f.regular.widthOfTextAtSize(label, 7.2), y: 20, size: 7.2, font: w.f.regular, color: C.muted });
  });
}

/**
 * Erzeugt das Angebots-PDF. Für Kunden nur bei vollständigen Firmendaten (sonst Fehler);
 * `preview: true` erlaubt eine Admin-Vorschau mit Wasserzeichen „ENTWURF – Firmendaten unvollständig“.
 */
export async function buildOfferPdf(offerId: string, opts: { preview?: boolean } = {}): Promise<Buffer> {
  const data = await loadOfferDoc(offerId);
  if (!data) throw new Error('Angebot nicht gefunden.');
  return renderOfferPdf(data, opts);
}

export type OfferPdfData = NonNullable<Awaited<ReturnType<typeof loadOfferDoc>>>;

/** Rendert das PDF aus bereits geladenen Daten (ohne Datenbankzugriff – gut testbar). */
export async function renderOfferPdf(data: OfferPdfData, opts: { preview?: boolean } = {}): Promise<Buffer> {
  const { offer, customer, company, readiness } = data;
  if (!readiness.ready && !opts.preview) {
    throw new Error(`Firmendaten unvollständig – Versand und PDF gesperrt: ${readiness.missing.join('; ')}`);
  }

  const doc = await PDFDocument.create();
  doc.setTitle(`Angebot ${offer.offerNumber}`);
  doc.setAuthor(company.name);
  doc.setProducer(company.name);
  doc.setCreator(company.name);
  doc.setSubject(`Angebot ${offer.offerNumber} für ${customer.companyName}`);
  const f: Fonts = { regular: await doc.embedFont(StandardFonts.Helvetica), bold: await doc.embedFont(StandardFonts.HelveticaBold) };
  const logoBytes = await readFile(path.join(process.cwd(), 'public', 'brand', 'logo-email-dark.png'));
  const logo = await doc.embedPng(logoBytes);

  const w = new Writer(doc, f, logo, { company: company.name, offerNumber: offer.offerNumber }, !readiness.ready);
  w.newPage(true);

  // Absenderzeile (Fensterumschlag) + Empfänger
  const cityLine = [company.postalCode, company.city].filter(Boolean).join(' ');
  const senderLine = [company.name, company.street, cityLine].filter(Boolean).join('  ·  ');
  const senderY = w.y;
  w.page.drawText(w.san(senderLine), { x: MX, y: senderY, size: 7, font: f.regular, color: C.muted });
  w.page.drawLine({ start: { x: MX, y: senderY - 3 }, end: { x: MX + w.width(senderLine, 7) , y: senderY - 3 }, thickness: 0.5, color: C.muted });
  const recipient = [customer.companyName, customer.contactPerson, customer.street, [customer.postalCode, customer.city].filter(Boolean).join(' ')].filter(Boolean) as string[];
  recipient.forEach((line, i) => {
    w.page.drawText(w.san(line, i === 0), { x: MX, y: senderY - 20 - i * 14, size: 10.5, font: i === 0 ? f.bold : f.regular, color: C.ink });
  });

  // Infoblock rechts
  const infoX = 360;
  const info: [string, string][] = [
    ['Angebotsnummer', offer.offerNumber],
    ['Datum', formatDate(offer.offerDate)],
    ...(offer.validUntil ? ([['Gültig bis', formatDate(offer.validUntil)]] as [string, string][]) : []),
    ['Kundennummer', customer.customerNumber],
  ];
  info.forEach(([k, v], i) => {
    const yy = senderY - 6 - i * 15;
    w.page.drawText(w.san(k), { x: infoX, y: yy, size: 8.5, font: f.regular, color: C.muted });
    w.page.drawText(w.san(v, true), { x: infoX + 88, y: yy, size: 9.5, font: f.bold, color: C.ink });
  });

  w.y = senderY - 20 - Math.max(recipient.length, 4) * 14 - 34;

  // Betreff
  w.paragraph(`Angebot ${offer.offerNumber}`, { size: 16, bold: true, lineHeight: 22 });
  w.page.drawRectangle({ x: MX, y: w.y - 2, width: 44, height: 2.5, color: C.gold });
  w.y -= 18;

  // Einleitung
  const greeting = customer.contactPerson ? `Guten Tag ${customer.contactPerson},` : 'Guten Tag,';
  w.paragraph(greeting, { gapAfter: 6 });
  const subject = offer.oilType ? `von ${offer.oilType}` : 'von gebrauchten Speiseölen und pflanzlichen Fetten';
  w.paragraph(
    `vielen Dank für Ihr Interesse an ${company.name}. Gern unterbreiten wir Ihnen das folgende Angebot zum Ankauf und zur Abholung ${subject} aus Ihrem Betrieb.`,
    { lineHeight: 14.5, gapAfter: 8 },
  );

  // Eckdaten
  const facts: [string, string][] = [];
  if (offer.oilType) facts.push(['Art des Öls', offer.oilType]);
  if (offer.estimatedQuantity) facts.push(['Geschätzte Menge', offer.estimatedQuantity]);
  if (customer.street) facts.push(['Abholadresse', [customer.street, [customer.postalCode, customer.city].filter(Boolean).join(' ')].filter(Boolean).join(', ')]);
  if (facts.length) {
    w.ensure(facts.length * 20 + 16);
    const top = w.y;
    w.page.drawRectangle({ x: MX, y: top - facts.length * 20 - 8, width: CW, height: facts.length * 20 + 8, color: C.ivory, borderColor: C.line, borderWidth: 0.7 });
    facts.forEach(([k, v], i) => {
      const yy = top - 20 - i * 20 + 6;
      w.page.drawText(w.san(k), { x: MX + 12, y: yy, size: 9, font: f.regular, color: C.muted });
      const lines = wrapText(w.san(v, true), CW - 150, (s) => f.bold.widthOfTextAtSize(s, 10));
      w.page.drawText(lines[0] ?? '', { x: MX + 130, y: yy, size: 10, font: f.bold, color: C.ink });
    });
    w.y = top - facts.length * 20 - 22;
  }

  if (offer.conditions?.trim()) {
    w.heading('Ankaufskonditionen');
    w.rich(offer.conditions);
  }
  if (offer.pickupAgreement?.trim()) {
    w.heading('Abholvereinbarung');
    w.rich(offer.pickupAgreement);
  }
  if (offer.additionalTerms?.trim()) {
    w.heading('Zusätzliche Bedingungen');
    w.rich(offer.additionalTerms);
  }

  const notes = taxNotes({ smallBusiness: company.smallBusiness, vatId: '', taxNumber: '' });
  if (notes.length) w.paragraph(notes.join(' '), { size: 8.5, color: C.muted, gapAfter: 6 });

  // Schluss
  w.ensure(110);
  w.y -= 6;
  w.paragraph('Bei Fragen oder für Anpassungen erreichen Sie uns jederzeit' + (company.phone ? ` unter ${company.phone}` : '') + '.', { gapAfter: 10 });
  w.paragraph('Mit freundlichen Grüßen', { gapAfter: 26 });
  w.paragraph(company.ownerName || company.name, { bold: true, lineHeight: 14 });
  if (company.ownerName) w.paragraph(company.name, { color: C.muted, size: 9.5 });

  // Hinweis (aus Einstellungen), oberhalb der Fußzeilendaten
  if (company.documentNote?.trim()) {
    w.ensure(54);
    w.y -= 14;
    const label = 'Hinweis:';
    w.page.drawText(w.san(label, true), { x: MX, y: w.y - 10, size: 10, font: f.bold, color: C.ink });
    w.page.drawLine({ start: { x: MX, y: w.y - 12 }, end: { x: MX + w.width(label, 10, true), y: w.y - 12 }, thickness: 0.8, color: C.ink });
    w.y -= 18;
    w.paragraph(company.documentNote.trim(), { size: 10, bold: true, lineHeight: 14 });
  }

  footer(w, company);
  return Buffer.from(await doc.save());
}
