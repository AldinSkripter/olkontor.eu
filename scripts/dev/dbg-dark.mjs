import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 390, height: 900 }, colorScheme: 'dark' }); const p = await c.newPage();
await p.goto('http://localhost:3001'+(process.argv[2]??'/'), { waitUntil: 'networkidle' });
await p.addStyleTag({ content: '.reveal{opacity:1!important;transform:none!important;transition:none!important}' });
const r = await new AxeBuilder({ page: p }).withRules(['color-contrast']).analyze();
for (const n of r.violations.flatMap((v) => v.nodes)) console.log(n.html.slice(0, 160), '\n  ', n.any[0].message.slice(0, 200));
await b.close();
