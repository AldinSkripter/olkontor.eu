import { chromium } from '@playwright/test';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
await page.goto('http://localhost:3000/', { waitUntil: 'networkidle' });
const svg = page.locator('svg[aria-label^="Illustration: Sammelfass"]');
await svg.screenshot({ path: '.shots/hero-art.png' });
await browser.close();
