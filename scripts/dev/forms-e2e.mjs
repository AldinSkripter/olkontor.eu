// Entwicklungshilfe: Ende-zu-Ende-Test der Formulare (Kontakt + Landingpage) per Browser.
import { chromium } from '@playwright/test';
const base = process.env.BASE_URL ?? 'http://localhost:3000';
const stamp = Date.now();
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();

// 1) Kontaktformular
await page.goto(base + '/kontakt', { waitUntil: 'networkidle' });
await page.waitForTimeout(3000);
await page.fill('input[name=name]', 'E2E Kontakt');
await page.fill('input[name=email]', `e2e-kontakt-${stamp}@example.com`);
await page.fill('textarea[name=message]', 'Testnachricht aus dem E2E-Test.');
// ohne Datenschutz-Haken: Fehler erwartet
await page.click('button[type=submit]');
await page.waitForTimeout(600); console.log('Fehler ohne Datenschutz sichtbar:', await page.locator('#contact-privacy-err').isVisible());
await page.check('input[name=privacyAccepted]');
await page.click('button[type=submit]');
await page.waitForSelector('text=Vielen Dank für Ihre Nachricht.', { timeout: 15000 });
console.log('Kontakt: Erfolgsmeldung sichtbar');

// 2) Landingpage-Formular
await page.goto(base + '/altspeiseoel-verkaufen?utm_source=google&utm_medium=cpc&utm_campaign=e2e', { waitUntil: 'networkidle' });
await page.waitForTimeout(3000);
await page.fill('input[name=companyName]', `E2E Restaurant ${stamp}`);
await page.selectOption('select[name=businessType]', 'RESTAURANT');
await page.fill('input[name=contactPerson]', 'Erika Test');
await page.fill('input[name=phone]', '+49 160 1234567');
await page.fill('input[name=email]', `e2e-lp-${stamp}@example.com`);
await page.fill('input[name=street]', 'Teststraße 1');
await page.fill('input[name=postalCode]', '77886');
await page.fill('input[name=city]', 'Lauf');
await page.selectOption('select[name=oilType]', { index: 1 });
await page.selectOption('select[name=monthlyVolume]', 'V50_100');
await page.locator('label:has-text("Ja")').first().click();
await page.locator('label:has-text("Regelmäßige Abholung")').first().click();
await page.check('input[name=privacyAccepted]');
await page.click('button[type=submit]');
await page.waitForSelector('text=Vielen Dank für Ihre Anfrage.', { timeout: 15000 });
console.log('Landingpage: Erfolgsmeldung sichtbar; Nummer:', await page.locator('strong.num-tabular').first().textContent());
console.log('STAMP', stamp);
await browser.close();
