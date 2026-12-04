// Rauchtest für Dashboard, Anfragen, Nachrichten und Kunden (CRM) gegen den laufenden Dev-Server.
// Aufruf: node scripts/dev/smoke-crm.mjs   (Dev-Server :3000, Test-Admin admin@test.local)
import { chromium } from '@playwright/test';

const base = process.env.BASE_URL ?? 'http://localhost:3000';
const email = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;
const stamp = Date.now().toString().slice(-6);

let failures = 0;
const ok = (cond, msg) => {
  console.log(`${cond ? 'OK  ' : 'FAIL'} ${msg}`);
  if (!cond) failures++;
};

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text()}`));

// Login
await page.goto(base + '/admin/login', { waitUntil: 'networkidle' });
await page.waitForTimeout(1500); // Hydration abwarten
await page.fill('input[name=email]', email);
await page.fill('input[name=password]', password);
await page.click('button[type=submit]');
await page.waitForURL('**/admin', { timeout: 20000 });
ok(true, 'Login');

// Öffentliche Anfrage + Kontaktnachricht über die API
const inq = await page.request.post(base + '/api/inquiries', {
  headers: { Origin: base, 'Content-Type': 'application/json' },
  data: {
    companyName: `Gasthaus Test ${stamp}`, businessType: 'RESTAURANT', contactPerson: 'Erika Muster', phone: '+49 160 8140656',
    email: `test${stamp}@example.com`, postalCode: '77855', city: 'Achern', street: 'Hauptstraße 1', oilType: 'Frittieröl',
    monthlyVolume: 'V100_200', hasContainer: 'JA', pickupPreference: 'REGELMAESSIG', message: 'Testanfrage', privacyAccepted: true,
    utm: { source: 'google', medium: 'cpc', campaign: 'test' }, landingPath: '/altspeiseoel-verkaufen',
  },
});
ok(inq.ok(), `Anfrage per API (${inq.status()})`);
const msg = await page.request.post(base + '/api/contact', {
  headers: { Origin: base, 'Content-Type': 'application/json' },
  data: { name: 'Max Kontakt', email: `kontakt${stamp}@example.com`, subject: 'Frage', message: 'Haben Sie Zeit für ein Gespräch?', privacyAccepted: true },
});
ok(msg.ok(), `Kontaktnachricht per API (${msg.status()})`);
await page.waitForTimeout(1500);

// Dashboard
await page.goto(base + '/admin', { waitUntil: 'networkidle' });
ok((await page.locator('h1').innerText()) === 'Dashboard', 'Dashboard lädt');
ok((await page.locator('text=Neue Anfragen').count()) > 0, 'Dashboard zeigt Kennzahlen');
await page.screenshot({ path: '.shots/f1-dashboard-1440.png', fullPage: true });

// Anfragen: Liste, Suche, Detail
await page.goto(base + `/admin/anfragen?q=${stamp}`, { waitUntil: 'networkidle' });
ok((await page.locator(`text=Gasthaus Test ${stamp}`).count()) > 0, 'Anfrage in Liste (Suche)');
await page.screenshot({ path: '.shots/f1-anfragen-1440.png', fullPage: true });
await page.click(`a:has-text("ANF-")`);
await page.waitForLoadState('networkidle');
await page.waitForTimeout(1500); // Hydration abwarten
ok((await page.locator('text=Google Ads').count()) > 0, 'Quelle Google Ads aus UTM erkannt');
await page.selectOption('select[name=status]', 'IN_BEARBEITUNG');
await page.click('button:has-text("Status speichern")');
await page.waitForSelector('text=Status: In Bearbeitung', { timeout: 10000 });
ok(true, 'Statuswechsel gespeichert');
await page.fill('textarea[name=internalNote]', 'Rückruf vereinbart');
await page.click('button:has-text("Notiz speichern")');
await page.waitForSelector('text=Notiz gespeichert.', { timeout: 10000 });
ok(true, 'Interne Notiz gespeichert');
// Antwort mit Platzhalter muss blockiert werden
await page.click('button:has-text("E-Mail senden")');
await page.waitForSelector('text=Platzhalter', { timeout: 10000 });
ok(true, 'Versand mit Platzhalter wird blockiert');
await page.screenshot({ path: '.shots/f1-anfrage-detail-1440.png', fullPage: true });
const inquiryUrl = page.url();

// Nachrichten
await page.goto(base + `/admin/nachrichten?q=${stamp}`, { waitUntil: 'networkidle' });
ok((await page.locator('text=Max Kontakt').count()) > 0, 'Nachricht in Liste');
await page.click('a:has-text("MSG-")');
await page.waitForLoadState('networkidle');
ok((await page.locator('text=Haben Sie Zeit').count()) > 0, 'Nachrichten-Detail');

// Kunden: Liste enthält automatisch angelegten Kunden
await page.goto(base + `/admin/kunden?q=${stamp}`, { waitUntil: 'networkidle' });
ok((await page.locator(`text=Gasthaus Test ${stamp}`).count()) > 0, 'Kunde aus Anfrage automatisch angelegt');

// Kunde manuell anlegen (Direktakquise)
await page.goto(base + '/admin/kunden/neu', { waitUntil: 'networkidle' });
await page.waitForTimeout(1200);
await page.fill('input[name=companyName]', `Hotel Direkt ${stamp}`);
await page.selectOption('select[name=businessType]', 'HOTEL');
await page.fill('input[name=contactPerson]', 'Hans Hotel');
await page.fill('input[name=email]', `hotel${stamp}@example.com`);
await page.fill('input[name=phone]', '07841 12345');
await page.fill('input[name=postalCode]', '77652');
await page.fill('input[name=city]', 'Offenburg');
await page.fill('input[name=estimatedLiters]', '250');
await page.check('input[name="allowedChannels[]"][value=EMAIL]');
await page.click('button:has-text("Kunde anlegen")');
await page.waitForURL(/\/admin\/kunden\/[a-z0-9]+\?ok=/, { timeout: 15000 });
ok(true, 'Kunde manuell angelegt');
const customerUrl = page.url().split('?')[0];
// Dublette mit gleicher E-Mail wird abgewiesen
await page.goto(base + '/admin/kunden/neu', { waitUntil: 'networkidle' });
await page.waitForTimeout(1200);
await page.fill('input[name=companyName]', `Hotel Dublette ${stamp}`);
await page.fill('input[name=email]', `hotel${stamp}@example.com`);
await page.click('button:has-text("Kunde anlegen")');
await page.waitForSelector('text=existiert bereits', { timeout: 10000 });
ok(true, 'Doppelte E-Mail wird abgewiesen');
// Ungültige PLZ
await page.fill('input[name=postalCode]', '12');
await page.fill('input[name=email]', '');
await page.click('button:has-text("Kunde anlegen")');
await page.waitForSelector('text=fünfstellige', { timeout: 10000 });
ok(true, 'Validierung PLZ');

// Profil: Notiz, Kontakt, Bearbeiten
await page.goto(customerUrl, { waitUntil: 'networkidle' });
await page.waitForTimeout(1500);
await page.fill('textarea[name=body] >> nth=1', 'Erster Kommentar zum Kunden');
await page.click('button:has-text("Kommentar speichern")');
await page.waitForSelector('text=Kommentar gespeichert.', { timeout: 10000 });
ok(true, 'Kommentar gespeichert');
await page.fill('input[name=subject] >> nth=0', 'Telefonat Erstkontakt');
await page.fill('textarea[name=body] >> nth=0', 'Interessiert, Rückruf nächste Woche');
await page.click('button:has-text("Kontakt speichern")');
await page.waitForSelector('text=Kontakt wurde eingetragen.', { timeout: 10000 });
ok(true, 'Kontakt eingetragen');
await page.goto(customerUrl, { waitUntil: 'networkidle' });
ok((await page.locator('text=Telefonat Erstkontakt').count()) > 0, 'Kommunikationshistorie zeigt Kontakt');
await page.fill('input[name=city]', 'Offenburg-Zell');
await page.click('button:has-text("Änderungen speichern")');
await page.waitForSelector('text=Stammdaten gespeichert.', { timeout: 10000 });
ok(true, 'Stammdaten bearbeitet');
// E-Mail ohne SMTP: kontrollierte Fehlermeldung, kein Absturz
await page.goto(customerUrl, { waitUntil: 'networkidle' });
await page.waitForTimeout(1500);
await page.fill('#mail-subject', 'Terminabstimmung');
await page.fill('#mail-body', 'Guten Tag Hans Hotel,\n\nwir würden gern einen Termin abstimmen.\n\nMit freundlichen Grüßen');
await page.click('button:has-text("E-Mail senden")');
await page.waitForSelector('[role=alert], [role=status]', { timeout: 15000 });
const mailFeedback = await page.locator('form:has(#mail-body) [role=alert], form:has(#mail-body) [role=status]').first().innerText();
ok(/gesendet|SMTP|Protokoll/.test(mailFeedback), `E-Mail-Versand liefert kontrollierte Rückmeldung: ${mailFeedback.slice(0, 80)}`);
await page.screenshot({ path: '.shots/f1-kunde-detail-1440.png', fullPage: true });

// CSV-Export
const exportRes = await page.request.get(base + `/admin/kunden/export?q=${stamp}`);
ok(exportRes.ok(), 'CSV-Export antwortet');
const csv = await exportRes.text();
ok(csv.charCodeAt(0) === 0xfeff && csv.includes('Firmenname;') && csv.includes(`Hotel Direkt ${stamp}`), 'CSV-Export Inhalt (BOM, Kopfzeile, Daten)');
ok(csv.includes("'+49 160 8140656"), 'CSV-Injection-Schutz bei Telefonnummer mit +');
// Export ohne Login → 401
const anon = await (await browser.newContext()).request.get(base + '/admin/kunden/export');
ok(anon.status() === 401 || anon.url().includes('/login'), `Export ohne Anmeldung abgewiesen (${anon.status()})`);

// CSV-Import (Roundtrip + neue Zeilen + Fehler + Duplikat)
const importCsv =
  csv.trimEnd() + '\r\n' +
  `;Import Neu ${stamp};Restaurant;Anna Neu;+49 7841 99999;neu${stamp}@example.com;Weg 3;77855;Achern;40;Ja;;Nach Vereinbarung;;;Neu;Manuell erfasst;;;\r\n` +
  `;Import Fehler ${stamp};Raumschiff;;;kaputt;;123;;;;;;;;Nirvana;;;;\r\n`;
await page.goto(base + '/admin/kunden/import', { waitUntil: 'networkidle' });
await page.waitForTimeout(1200);
await page.setInputFiles('#csv-file', { name: 'import.csv', mimeType: 'text/csv', buffer: Buffer.from(importCsv, 'utf8') });
await page.click('button:has-text("Datei prüfen")');
await page.waitForSelector('text=Importierbar', { timeout: 15000 });
const stats = await page.locator('dl').first().innerText();
console.log('Import-Vorschau:', stats.replace(/\s+/g, ' '));
ok(/Importierbar\s*1\b/i.test(stats), 'Import: 1 gültige neue Zeile');
ok((await page.locator('text=Fehlerbericht').count()) > 0, 'Import: Fehlerbericht sichtbar');
ok((await page.locator('text=Duplikate – werden übersprungen').count()) > 0, 'Import: Duplikate erkannt');
await page.screenshot({ path: '.shots/f1-import-1440.png', fullPage: true });
await page.click('button:has-text("jetzt importieren")');
await page.waitForSelector('text=importiert', { timeout: 15000 });
ok(true, 'Import bestätigt');
await page.goto(base + `/admin/kunden?q=Import Neu ${stamp}`, { waitUntil: 'networkidle' });
ok((await page.locator(`text=Import Neu ${stamp}`).count()) > 0, 'Importierter Kunde in Liste');

// DSGVO: JSON-Export + Löschen (Kunde ohne Abholungen → hart gelöscht)
const jsonRes = await page.request.get(customerUrl + '/export');
ok(jsonRes.ok() && (await jsonRes.json()).kunde?.companyName === `Hotel Direkt ${stamp}`, 'DSGVO-Datenauszug (JSON)');
await page.goto(customerUrl, { waitUntil: 'networkidle' });
await page.waitForTimeout(1200);
await page.click('button:has-text("Kunde löschen")');
await page.click('dialog[open] button:has-text("Endgültig löschen")');
await page.waitForURL(/\/admin\/kunden\?ok=/, { timeout: 15000 });
ok((await page.locator('text=gelöscht').count()) > 0, 'Kunde gelöscht (DSGVO)');
const gone = await page.goto(customerUrl);
ok(gone.status() === 404, 'Gelöschter Kunde liefert 404');

// Mobil: kein horizontaler Overflow
for (const path of ['/admin', '/admin/anfragen', inquiryUrl.replace(base, ''), '/admin/nachrichten', '/admin/kunden', '/admin/kunden/neu', '/admin/kunden/import']) {
  const m = await browser.newContext({ viewport: { width: 390, height: 800 } });
  const mp = await m.newPage();
  await mp.goto(base + '/admin/login', { waitUntil: 'networkidle' });
  await mp.waitForTimeout(1500);
  await mp.fill('input[name=email]', email);
  await mp.fill('input[name=password]', password);
  await mp.click('button[type=submit]');
  await mp.waitForURL('**/admin');
  await mp.goto(base + path, { waitUntil: 'networkidle' });
  const overflow = await mp.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  ok(overflow <= 0, `Mobil 390px ohne horizontalen Overflow: ${path} (${overflow}px)`);
  if (path === '/admin/kunden' || path === '/admin') await mp.screenshot({ path: `.shots/f1-mobil${path.replace(/\W+/g, '_')}-390.png`, fullPage: true });
  await m.close();
}

const relevant = errors.filter((e) => !/favicon|Failed to load resource.*(401|404)/.test(e));
ok(relevant.length === 0, `Keine Browserfehler${relevant.length ? ': ' + relevant.slice(0, 3).join(' | ') : ''}`);
await browser.close();
console.log(failures ? `\n${failures} Prüfung(en) fehlgeschlagen` : '\nAlle Prüfungen bestanden');
process.exit(failures ? 1 : 0);
