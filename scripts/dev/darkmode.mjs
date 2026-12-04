// Prüft die Darstellung bei aktivem Dunkelmodus des Geräts (prefers-color-scheme: dark) UND erzwungener Browser-Abdunklung (Chrome Auto-Dark).
import { chromium } from '@playwright/test';
const base = process.env.BASE_URL ?? 'http://localhost:3000';
const tag = process.argv[2] ?? 'x';
for (const [name, args] of [['prefers-dark', []], ['force-dark', ['--enable-features=WebContentsForceDark']]]) {
  const b = await chromium.launch({ args });
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark', isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const p = await c.newPage();
  await p.goto(base + '/', { waitUntil: 'networkidle' });
  await p.addStyleTag({ content: '.reveal{opacity:1!important;transform:none!important}' });
  const info = await p.evaluate(() => ({ scheme: getComputedStyle(document.documentElement).colorScheme, bg: getComputedStyle(document.body).backgroundColor, meta: document.querySelector('meta[name=color-scheme]')?.content }));
  console.log(tag, name, JSON.stringify(info));
  await p.screenshot({ path: `.shots/dark-${tag}-${name}.png`, fullPage: false });
  await p.evaluate(() => window.scrollTo(0, 1800)); await p.waitForTimeout(300);
  await p.screenshot({ path: `.shots/dark-${tag}-${name}-2.png` });
  await b.close();
}
