// Reproduziert Chromes erzwungene Abdunklung (Android „Auto Dark Mode“) – sichtbarer Browser nötig.
import { chromium } from '@playwright/test';
const base = process.env.BASE_URL ?? 'http://localhost:3000';
const tag = process.argv[2] ?? 'x';
const b = await chromium.launch({ headless: false, args: ['--enable-features=WebContentsForceDark:inversion_method/cielab_based/image_behavior/none', '--force-dark-mode'] });
const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const p = await c.newPage();
await p.goto(base + '/', { waitUntil: 'networkidle' });
await p.addStyleTag({ content: '.reveal{opacity:1!important;transform:none!important}' });
await p.evaluate(() => window.scrollTo(0, 880)); await p.waitForTimeout(500);
await p.screenshot({ path: `.shots/forcedark-${tag}.png` });
await b.close();
