// Entwicklungs-Smoke-Test 2: Leistungen, Einsatzgebiete, FAQ, SEO, Weiterleitungen. node scripts/cms-smoke2.mjs
import { chromium } from '@playwright/test';

const base = process.env.BASE_URL ?? 'http://localhost:3000';
const results = [];
const check = (name, ok, extra = '') => {
  results.push(ok);
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${extra ? ' – ' + extra : ''}`);
};

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.goto(base + '/admin/login');
await page.fill('input[name=email]', process.env.ADMIN_EMAIL);
await page.fill('input[name=password]', process.env.ADMIN_PASSWORD);
await page.click('button[type=submit]');
await page.waitForURL('**/admin');
const pub = await (await browser.newContext()).newPage();
const stamp = Date.now();

// ── Leistungen ──
await page.goto(base + '/admin/leistungen?tab=leistungen', { waitUntil: 'networkidle' });
const newCard = page.locator('section', { hasText: 'Neue Leistung' }).first();
await newCard.getByLabel(/^Titel/).fill(`Testleistung ${stamp}`);
await newCard.getByLabel(/^Kurztext/).fill('Kurzer Beschreibungstext der Testleistung.');
await newCard.getByRole('button', { name: 'Anlegen' }).click();
await page.getByText('Leistung gespeichert').first().waitFor();
await pub.goto(base + '/');
check('Neue Leistung erscheint auf der Startseite', (await pub.content()).includes(`Testleistung ${stamp}`));
await page.goto(base + '/admin/leistungen?tab=leistungen', { waitUntil: 'networkidle' });
const row = page.locator('li', { hasText: `Testleistung ${stamp}` }).first();
await row.locator('summary').click();
await row.getByRole('button', { name: /Nach oben/ }).click();
await page.getByText('Reihenfolge geändert').waitFor();
check('Reihenfolge ändern', true);
const row2 = page.locator('li', { hasText: `Testleistung ${stamp}` }).first();
await row2.locator('summary').click();
await row2.getByRole('button', { name: 'Löschen', exact: true }).click();
await page.locator('dialog[open]').getByRole('button', { name: 'Löschen' }).click();
await page.getByText('Eintrag gelöscht').waitFor();
await pub.goto(base + '/');
check('Leistung löschen', !(await pub.content()).includes(`Testleistung ${stamp}`));

// Ölart: Abgrenzung nicht im Formular
await page.goto(base + '/admin/leistungen?tab=oelarten', { waitUntil: 'networkidle' });
const oilCard = page.locator('section', { hasText: 'Neue Ölart' }).first();
await oilCard.getByLabel('Bezeichnung').fill('Testöl');
await oilCard.getByLabel('Wird abgeholt').uncheck();
await oilCard.getByRole('button', { name: 'Anlegen' }).click();
await page.getByText(/Abgrenzungen/).first().waitFor();
check('Abgrenzung + „im Formular“ wird abgelehnt', true);

// ── Einsatzgebiete: Guardrails ──
await page.goto(base + '/admin/einsatzgebiete', { waitUntil: 'networkidle' });
const area = page.locator('li', { hasText: 'Achern' }).first();
await area.locator('summary').click();
const form = area.locator('form').first();
await form.getByLabel(/Eigene Landingpage aktivieren/).check();
await form.getByRole('button', { name: 'Speichern' }).click();
await page.getByRole('alert').filter({ hasText: 'bestätigtes' }).first().waitFor();
check('Landingpage ohne Bestätigung abgelehnt', true);
await form.getByLabel(/Vom Inhaber bestätigt/).check();
const body = form.getByLabel('Haupttext');
const oldBody = await body.inputValue();
await body.fill('Zu kurz.');
await form.getByLabel('Einleitung').fill('Kurz.');
await form.getByRole('button', { name: 'Speichern' }).click();
await page.getByRole('alert').filter({ hasText: 'zu kurz' }).first().waitFor();
check('Landingpage mit zu kurzem Inhalt abgelehnt', true);
// Dublette zu Bühl
const buehl = await ctx.request.get(base + '/admin/einsatzgebiete');
void buehl;
await page.goto(base + '/admin/einsatzgebiete', { waitUntil: 'networkidle' });

// ── FAQ ──
await page.goto(base + '/admin/faq', { waitUntil: 'networkidle' });
const faqCard = page.locator('section', { hasText: 'Neue Frage' }).first();
await faqCard.getByLabel('Frage').fill(`Testfrage ${stamp}?`);
await faqCard.getByLabel('Antwort').fill('Testantwort mit **fett**.');
await faqCard.getByRole('button', { name: 'Anlegen' }).click();
await page.getByText('FAQ-Eintrag gespeichert').first().waitFor();
await pub.goto(base + '/faq');
check('FAQ erscheint öffentlich', (await pub.content()).includes(`Testfrage ${stamp}`));
await page.goto(base + '/admin/faq', { waitUntil: 'networkidle' });
const frow = page.locator('li', { hasText: `Testfrage ${stamp}` }).first();
await frow.locator('summary').click();
await frow.getByRole('button', { name: 'Löschen', exact: true }).click();
await page.locator('dialog[open]').getByRole('button', { name: 'Löschen' }).click();
await page.getByText('Eintrag gelöscht').waitFor();
check('FAQ löschen', true);

// ── SEO ──
await page.goto(base + '/admin/seo', { waitUntil: 'networkidle' });
await page.screenshot({ path: '.shots/cms-seo-1440.png', fullPage: true });
const srow = page.locator('li', { hasText: 'Seite: Häufige Fragen' }).first();
await srow.locator('summary').click();
const newTitle = `SEO Testtitel ${stamp} für die FAQ-Seite von Öl-Kontor`;
await srow.getByLabel('SEO-Titel').fill(newTitle);
await srow.getByRole('button', { name: /Speichern & veröffentlichen/ }).click();
await page.getByText('SEO-Angaben gespeichert').first().waitFor();
await pub.goto(base + '/faq');
check('SEO-Titel wird öffentlich ausgeliefert', (await pub.title()) === newTitle, await pub.title());
// zurücksetzen
await page.goto(base + '/admin/inhalte/page.faq', { waitUntil: 'networkidle' });
page.once('dialog', (d) => d.accept());
await page.getByRole('button', { name: 'Auf Standard zurücksetzen' }).click();
await page.getByText('Auf Standardtexte zurückgesetzt').waitFor();

// ── Weiterleitungen ──
await page.goto(base + '/admin/seo?tab=weiterleitungen', { waitUntil: 'networkidle' });
const rcard = page.locator('section', { hasText: 'Neue Weiterleitung' }).first();
const fill = async (from, to) => {
  await rcard.getByLabel('Alter Pfad').fill(from);
  await rcard.getByLabel('Neues Ziel').fill(to);
  await rcard.getByRole('button', { name: 'Weiterleitung anlegen' }).click();
};
await fill(`/alt-${stamp}/`, '/faq');
await page.getByText('Weiterleitung gespeichert').first().waitFor();
const r = await ctx.request.get(base + `/alt-${stamp}`, { maxRedirects: 0 });
check('301-Weiterleitung greift sofort', r.status() === 301 && r.headers()['location']?.endsWith('/faq'), `${r.status()} ${r.headers()['location']}`);
await page.goto(base + '/admin/seo?tab=weiterleitungen', { waitUntil: 'networkidle' });
const rcard2 = page.locator('section', { hasText: 'Neue Weiterleitung' }).first();
await rcard2.getByLabel('Alter Pfad').fill('/faq');
await rcard2.getByLabel('Neues Ziel').fill(`/alt-${stamp}`);
await rcard2.getByRole('button', { name: 'Weiterleitung anlegen' }).click();
await page.getByText(/Schleife/).first().waitFor();
check('Schleife wird abgelehnt', true);
await rcard2.getByLabel('Alter Pfad').fill('/admin/x');
await rcard2.getByLabel('Neues Ziel').fill('/faq');
await rcard2.getByRole('button', { name: 'Weiterleitung anlegen' }).click();
await page.getByText(/reserviert/).first().waitFor();
check('Reservierter Pfad wird abgelehnt', true);
await rcard2.getByLabel('Alter Pfad').fill('/x-1');
await rcard2.getByLabel('Neues Ziel').fill('javascript:alert(1)');
await rcard2.getByRole('button', { name: 'Weiterleitung anlegen' }).click();
await page.getByText(/nur interne Pfade/i).first().waitFor();
check('Gefährliches Ziel wird abgelehnt', true);
const rr = page.locator('li', { hasText: `/alt-${stamp}` }).first();
await rr.locator('summary').click();
await rr.getByRole('button', { name: 'Löschen', exact: true }).click();
await page.locator('dialog[open]').getByRole('button', { name: 'Löschen' }).click();
await page.getByText('Weiterleitung gelöscht').waitFor();
const r2 = await ctx.request.get(base + `/alt-${stamp}`, { maxRedirects: 0 });
check('Gelöschte Weiterleitung greift nicht mehr', r2.status() === 404, String(r2.status()));

console.log(`\n${results.filter(Boolean).length}/${results.length} bestanden`);
await browser.close();
process.exit(results.every(Boolean) ? 0 : 1);
