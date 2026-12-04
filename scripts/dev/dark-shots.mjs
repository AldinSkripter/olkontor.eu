// Screenshots im Dunkelmodus (prefers-color-scheme: dark). Aufruf: node scripts/dev/dark-shots.mjs /pfad [breite] [scrollY,scrollY]
import { chromium } from '@playwright/test';
const base = process.env.BASE_URL ?? 'http://localhost:3001';
const path = process.argv[2] ?? '/';
const w = Number(process.argv[3] ?? 390);
const ys = (process.argv[4] ?? '0').split(',').map(Number);
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: w, height: w < 600 ? 844 : 900 }, colorScheme: 'dark', isMobile: w < 600, deviceScaleFactor: 1 });
const p = await c.newPage();
await p.goto(base + path, { waitUntil: 'networkidle' });
await p.addStyleTag({ content: '.reveal{opacity:1!important;transform:none!important}' });
const ok = p.getByRole('button', { name: 'Verstanden' }); if (await ok.count()) await ok.click().catch(() => {});
for (const y of ys) {
  await p.evaluate((yy) => window.scrollTo(0, yy), y); await p.waitForTimeout(250);
  const name = `.shots/dkx${path.replace(/\W+/g, '_')}-${w}-${y}.png`;
  await p.screenshot({ path: name }); console.log(name);
}
await b.close();
