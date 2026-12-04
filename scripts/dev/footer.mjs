import { chromium } from '@playwright/test';
const b = await chromium.launch();
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: w < 600, deviceScaleFactor: 2 });
  const p = await c.newPage();
  await p.goto('http://localhost:3001/', { waitUntil: 'networkidle' });
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(600);
  const ok = p.getByRole('button', { name: 'Verstanden' }); if (await ok.count()) await ok.click();
  await p.waitForTimeout(400);
  await p.screenshot({ path: `.shots/footer-${w}.png` });
  await c.close();
}
await b.close();
