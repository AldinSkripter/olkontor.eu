import 'server-only';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, rgb, type PDFPage } from 'pdf-lib';
import QRCode from 'qrcode';
import { epcPayload, invoiceTotals, type BankAccount, type InvoiceInput } from '@/lib/services/invoice-logic';
import type { Company } from '@/lib/settings';
import { euro } from '@/lib/trade';
import { wrapText } from './wrap';

const W = 595.28;
const H = 841.89;
const left = 44;
const right = W - left;
const width = right - left;
const ink = rgb(0.10, 0.10, 0.10);
const muted = rgb(0.36, 0.34, 0.30);
const gold = rgb(0.83, 0.63, 0.09);
const ivory = rgb(0.98, 0.97, 0.94);
const line = rgb(0.86, 0.83, 0.76);
const white = rgb(1, 1, 1);

const date = (key: string) => key.split('-').reverse().join('.');
const fontDir = join(process.cwd(), 'node_modules', 'dejavu-fonts-ttf', 'ttf');
let assets: Promise<Buffer[]> | undefined;

type DocumentData = {
  number: string;
  issuedOn: string;
  dueOn: string | null;
  form: InvoiceInput;
  company: Company;
  bank: BankAccount | null;
};

export async function renderInvoicePdf({ number, issuedOn, dueOn, form, company, bank }: DocumentData) {
  assets ??= Promise.all([
    readFile(join(fontDir, 'DejaVuSans.ttf')),
    readFile(join(fontDir, 'DejaVuSans-Bold.ttf')),
    readFile(join(process.cwd(), 'public', 'brand', 'logo-email.png')),
  ]).catch((error) => {
    assets = undefined;
    throw error;
  });
  const [regularBytes, boldBytes, logoBytes] = await assets;
  const doc = await PDFDocument.create();
  doc.setTitle(`Rechnung ${number} | ${company.name}`);
  doc.setAuthor(company.name);
  doc.registerFontkit(fontkit);
  const regular = await doc.embedFont(regularBytes, { subset: true });
  const bold = await doc.embedFont(boldBytes, { subset: true });
  const logo = await doc.embedPng(logoBytes);
  const totals = invoiceTotals(form.positions, form.taxMode);
  const sellingPrice = totals.rate > 0 ? 'Netto' : 'Betrag';
  let page: PDFPage;
  let y = 0;
  const measure = (value: string, size: number, heavy = false) => (heavy ? bold : regular).widthOfTextAtSize(value, size);
  const lines = (value: string, maxWidth: number, size = 10, heavy = false) =>
    wrapText(value.replace(/\s+/g, ' '), maxWidth, (part) => measure(part, size, heavy));

  function text(value: string, x: number, baseline: number, size = 10, heavy = false, color = ink, alignRight = false) {
    if (!value) return;
    page.drawText(value, { x: alignRight ? x - measure(value, size, heavy) : x, y: baseline, size, font: heavy ? bold : regular, color });
  }

  function box(x: number, bottom: number, w: number, height: number, color = ivory) {
    page.drawRectangle({ x, y: bottom, width: w, height, color });
  }

  function rule(baseline: number) {
    page.drawLine({ start: { x: left, y: baseline }, end: { x: right, y: baseline }, thickness: 0.7, color: line });
  }

  function newPage(first = false) {
    page = doc.addPage([W, H]);
    const top = H - 37;
    box(left, top - 69, width, 69);
    box(left, top - 69, width, 3, gold);
    const scale = Math.min(140 / logo.width, 36 / logo.height);
    page.drawImage(logo, { x: left + 14, y: top - 35 - logo.height * scale / 2, width: logo.width * scale, height: logo.height * scale });
    text('RECHNUNG', right - 14, top - 25, 9, true, muted, true);
    text(number, right - 14, top - 48, 16, true, ink, true);
    y = top - (first ? 98 : 90);
  }

  function ensure(height: number) {
    if (y - height < 55) newPage();
  }

  function block(values: string[], x: number, start: number, maxWidth: number, size = 10, step = 15) {
    let baseline = start;
    for (const value of values.filter(Boolean)) {
      for (const part of lines(value, maxWidth, size)) {
        text(part, x, baseline, size);
        baseline -= step;
      }
    }
    return baseline;
  }

  function tableHeader() {
    box(left, y - 25, width, 25);
    text('Pos.', left + 8, y - 16, 8, true);
    text('Bezeichnung', left + 38, y - 16, 8, true);
    text('Menge', left + 327, y - 16, 8, true, ink, true);
    text(`Einzelpreis ${sellingPrice}`, left + 411, y - 16, 8, true, ink, true);
    text(`Gesamt ${sellingPrice}`, right - 8, y - 16, 8, true, ink, true);
    y -= 26;
  }

  newPage(true);
  const half = width / 2;
  text('RECHNUNGSEMPFÄNGER', left, y, 8, true, muted);
  text('RECHNUNGSAUSSTELLER', left + half, y, 8, true, muted);
  const recipientEnd = block([form.recipientName, form.street, `${form.postalCode} ${form.city}`, form.country], left, y - 18, half - 18);
  const issuerEnd = block([
    company.name, company.ownerName === company.name ? '' : company.ownerName,
    company.street, `${company.postalCode} ${company.city}`, company.country, company.email,
    company.vatId ? `USt-IdNr. ${company.vatId}` : `Steuernummer ${company.taxNumber}`,
  ], left + half, y - 18, half - 12);
  y = Math.min(recipientEnd, issuerEnd) - 7;
  ensure(66);
  box(left, y - 45, width, 45);
  const dates = [
    ['Rechnungsdatum', date(issuedOn)],
    ['Liefer- / Leistungsdatum', date(form.deliveredOn)],
    form.paid ? ['Zahlungsstatus', 'Bereits bezahlt'] : ['Fällig am', date(dueOn!)],
  ];
  dates.forEach(([label, value], index) => {
    const x = left + 10 + index * width / 3;
    text(label, x, y - 15, 8, true, muted);
    text(value, x, y - 33, 11, true);
  });
  y -= 65;
  ensure(55);
  tableHeader();

  form.positions.forEach((item, index) => {
    const description = lines(item.description, 240);
    const height = description.length * 14 + 12;
    if (y - height < 55) {
      newPage();
      tableHeader();
    }
    const baseline = y - 13;
    text(String(index + 1), left + 8, baseline, 9, false, muted);
    description.forEach((part, i) => text(part, left + 38, baseline - i * 14));
    text(String(item.quantity), left + 327, baseline, 9, false, ink, true);
    text(euro(item.unitCents), left + 411, baseline, 9, false, ink, true);
    text(euro(item.quantity * item.unitCents), right - 8, baseline, 9, true, ink, true);
    y -= height;
    rule(y);
  });

  y -= 15;
  ensure(114);
  if (totals.rate) {
    text('Nettobetrag', left + 270, y - 11, 10);
    text(euro(totals.net), right - 10, y - 11, 10, false, ink, true);
    text(`Umsatzsteuer (${totals.rate} %)`, left + 270, y - 29, 10);
    text(euro(totals.tax), right - 10, y - 29, 10, false, ink, true);
    y -= 42;
  }
  box(left + 260, y - 33, width - 260, 33);
  box(left + 260, y - 33, 3, 33, gold);
  text('Rechnungsbetrag', left + 270, y - 21, 10, true);
  text(euro(totals.total), right - 10, y - 22, 14, true, ink, true);
  y -= 51;
  if (form.taxMode === 'small') {
    y = block(['Für diese Lieferung oder Leistung gilt die Steuerbefreiung für Kleinunternehmer gemäß § 19 UStG.'], left, y, width, 9) - 4;
  } else if (form.taxMode === 'margin') {
    y = block(['Gebrauchtgegenstände/Sonderregelung (§ 25a UStG)'], left, y, width, 9) - 4;
  }

  if (bank) {
    ensure(161);
    box(left, y - 145, width, 145);
    text('SEPA-ÜBERWEISUNG', left + 13, y - 20, 9, true, muted);
    block([
      bank.holder, `IBAN ${bank.iban.match(/.{1,4}/g)!.join(' ')}`, bank.bic ? `BIC ${bank.bic}` : '',
      `Betrag ${euro(totals.total)}`, `Verwendungszweck ${number}`,
    ], left + 13, y - 39, 320, 9, 15);
    const matrix = QRCode.create(epcPayload(bank, totals.total, number), { errorCorrectionLevel: 'M' }).modules;
    const size = 102;
    const cell = size / (matrix.size + 8);
    const x = right - size - 13;
    const bottom = y - size - 10;
    box(x, bottom, size, size, white);
    for (let row = 0; row < matrix.size; row++) {
      for (let col = 0; col < matrix.size; col++) {
        if (matrix.get(row, col)) box(x + (col + 4) * cell, bottom + (matrix.size + 3 - row) * cell, cell, cell, ink);
      }
    }
    text('Mit Banking-App scannen', right - 14, y - 129, 8, false, muted, true);
  } else {
    ensure(24);
    text('Der Rechnungsbetrag wurde bereits bezahlt.', left, y - 10, 10);
  }

  const pages = doc.getPages();
  pages.forEach((current, index) => {
    page = current;
    rule(45);
    text('Vielen Dank für Ihr Vertrauen.', left, 29, 8, false, muted);
    text(`Seite ${index + 1} / ${pages.length}`, right, 29, 8, false, muted, true);
  });
  return Buffer.from(await doc.save());
}
