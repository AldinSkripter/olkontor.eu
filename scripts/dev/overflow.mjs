import { chromium } from '@playwright/test';
const paths = process.argv.slice(2);
const b = await chromium.launch();
for (const p of paths) for (const w of [320,375,390,430,768,1024,1280,1440,1920]) {
  const c = await b.newContext({ viewport: { width: w, height: 900 } }); const pg = await c.newPage();
  await pg.goto('http://localhost:3000' + p, { waitUntil: 'networkidle' });
  const r = await pg.evaluate(() => { const d = document.documentElement; const bad = []; for (const el of document.querySelectorAll('body *')) { const r = el.getBoundingClientRect(); if (r.right > d.clientWidth + 1) bad.push(el.tagName + '.' + String(el.className).slice(0, 50) + ' ' + Math.round(r.right)); } return { over: d.scrollWidth - d.clientWidth, bad: bad.slice(0, 3) }; });
  if (r.over > 0) console.log(p, w, r.over, r.bad.join(' | '));
  await c.close();
}
await b.close(); console.log('fertig');
