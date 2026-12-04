// Entwicklungshilfe: Screenshot mit weggeklicktem Cookie-Hinweis. node scripts/p3shot.mjs /pfad 1440,390 [--full] [--clip=0,0,1440,900]
import { chromium } from '@playwright/test';
const [, , path = '/', widths = '1440', ...flags] = process.argv;
const base = process.env.BASE_URL ?? 'http://localhost:3000';
const clip = flags.find((f) => f.startsWith('--clip='))?.slice(7).split(',').map(Number);
const browser = await chromium.launch();
for (const w of widths.split(',').map(Number)) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 600 ? 800 : 900 } });
  const page = await ctx.newPage();
  await page.goto(base + path, { waitUntil: 'networkidle' });
  const ok = page.getByRole('button', { name: /Verstanden|Nur notwendige/ }).first();
  if (await ok.isVisible().catch(() => false)) await ok.click();
  await page.addStyleTag({ content: '.reveal{opacity:1!important;transform:none!important}' });
  await page.waitForTimeout(500);
  const name = `.shots/p3${path.replace(/\W+/g, '_')}-${w}.png`;
  await page.screenshot({ path: name, fullPage: flags.includes('--full') && !clip, clip: clip ? { x: clip[0], y: clip[1], width: clip[2], height: clip[3] } : undefined });
  console.log(name, 'Overflow:', await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth));
  await ctx.close();
}
await browser.close();
