// Screenshots der CMS-Seiten bei 1440 und 390 px (Entwicklungshilfe). node scripts/cms-shots.mjs [pfad,pfad]
import { chromium } from '@playwright/test';
const base = process.env.BASE_URL ?? 'http://localhost:3000';
const paths = (process.argv[2] ?? '/admin/inhalte,/admin/inhalte/home.hero,/admin/medien,/admin/leistungen,/admin/einsatzgebiete,/admin/faq,/admin/seo').split(',');
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.goto(base + '/admin/login');
await page.fill('input[name=email]', process.env.ADMIN_EMAIL);
await page.fill('input[name=password]', process.env.ADMIN_PASSWORD);
await page.click('button[type=submit]');
await page.waitForURL('**/admin');
for (const w of [1440, 390]) {
  await page.setViewportSize({ width: w, height: w < 600 ? 800 : 900 });
  for (const p of paths) {
    await page.goto(base + p, { waitUntil: 'networkidle' });
    const name = `.shots/cms${p.replace(/\W+/g, '_')}-${w}.png`;
    await page.screenshot({ path: name, fullPage: true });
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    console.log(name, 'Overflow px:', over);
  }
}
await browser.close();
