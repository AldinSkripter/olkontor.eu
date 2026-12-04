// Smoke-Test + Screenshots der System-Adminseiten: node tests/e2e/system-pages.e2e.mjs
import { chromium } from '@playwright/test';
const base = process.env.BASE_URL ?? 'http://localhost:3000';
const paths = ['/admin/einstellungen', '/admin/einstellungen?gruppe=legal', '/admin/einstellungen?gruppe=smtp', '/admin/einstellungen?gruppe=privacy', '/admin/email', '/admin/email/inquiry_received', '/admin/email/protokoll', '/admin/marketing', '/admin/einrichtung', '/admin/sicherheit', '/admin/protokolle', '/admin/protokolle?typ=fehler', '/admin/datenschutz'];
const browser = await chromium.launch();
let failed = 0;
for (const w of [1440, 390]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 600 ? 800 : 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto(base + '/admin/login');
  await page.fill('input[name=email]', process.env.ADMIN_EMAIL);
  await page.fill('input[name=password]', process.env.ADMIN_PASSWORD);
  await page.click('button[type=submit]');
  await page.waitForURL('**/admin');
  for (const p of paths) {
    const res = await page.goto(base + p, { waitUntil: 'networkidle' });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const name = `.shots/sys${p.replace(/\W+/g, '_')}-${w}.png`;
    await page.screenshot({ path: name, fullPage: true });
    const ok = res.status() === 200 && overflow <= 0;
    if (!ok) failed++;
    console.log(ok ? 'OK  ' : 'FAIL', w, p, res.status(), 'overflow', overflow);
  }
  if (errors.length) { console.log('Konsolenfehler:', [...new Set(errors)].slice(0, 5)); }
  await ctx.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
