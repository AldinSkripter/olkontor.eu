// Erstellt Screenshots (Entwicklungshilfe): node scripts/dev/shots.mjs <pfad> [breite,breite] [--full]
import { chromium } from '@playwright/test';
const [, , path = '/', widths = '1440', ...flags] = process.argv;
const full = flags.includes('--full');
const base = process.env.BASE_URL ?? 'http://localhost:3000';
const browser = await chromium.launch();
for (const w of widths.split(',').map(Number)) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 600 ? 800 : 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto(base + path, { waitUntil: 'networkidle' });
  await page.addStyleTag({ content: '.reveal{opacity:1!important;transform:none!important}' });
  await page.waitForTimeout(400);
  const name = `.shots/${path.replace(/\W+/g, '_') || 'home'}-${w}.png`;
  await page.screenshot({ path: name, fullPage: full });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  console.log(name, 'horizontaler Overflow px:', overflow);
  await ctx.close();
}
await browser.close();
