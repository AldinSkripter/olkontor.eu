// Entwicklungshilfe: meldet sich im Admin an und erstellt Screenshots. node scripts/dev/adminshot.mjs /admin/anfragen 1440,390
import { chromium } from '@playwright/test';
const [, , path = '/admin', widths = '1440'] = process.argv;
const base = process.env.BASE_URL ?? 'http://localhost:3000';
const browser = await chromium.launch();
for (const w of widths.split(',').map(Number)) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 600 ? 800 : 900 } });
  const page = await ctx.newPage();
  await page.goto(base + '/admin/login');
  await page.fill('input[name=email]', process.env.ADMIN_EMAIL);
  await page.fill('input[name=password]', process.env.ADMIN_PASSWORD);
  await page.click('button[type=submit]');
  await page.waitForURL('**/admin', { timeout: 15000 });
  await page.goto(base + path, { waitUntil: 'networkidle' });
  const name = `.shots/admin${path.replace(/\W+/g, '_')}-${w}.png`;
  await page.screenshot({ path: name, fullPage: true });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  console.log(name, 'Overflow px:', overflow);
  await ctx.close();
}
await browser.close();
