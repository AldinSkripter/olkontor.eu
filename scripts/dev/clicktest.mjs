import { chromium } from '@playwright/test';
const base = 'http://localhost:3000';
const browser = await chromium.launch();
for (const w of [1440, 390]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 850 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)));
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message.slice(0, 200)));
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  if (w < 1024) await page.getByRole('button', { name: 'Menü öffnen' }).click();
  const link = w < 1024 ? page.getByRole('dialog', { name: 'Menü' }).getByRole('link', { name: 'Kontakt' }) : page.getByRole('navigation', { name: 'Hauptnavigation' }).getByRole('link', { name: 'Kontakt' });
  await link.click();
  await page.waitForURL('**/kontakt', { timeout: 8000 }).catch(() => {});
  console.log(w, 'URL nach Klick:', page.url(), '| H1:', await page.locator('h1').first().textContent().catch(() => 'keine'));
  console.log(w, 'Konsolenfehler:', errors.length ? errors : 'keine');
  await ctx.close();
}
await browser.close();
