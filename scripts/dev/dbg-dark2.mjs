import { chromium } from '@playwright/test';
const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 390, height: 900 }, colorScheme: 'dark' }); const p = await c.newPage();
await p.goto('http://localhost:3001' + (process.argv[2] ?? '/'), { waitUntil: 'networkidle' });
const r = await p.evaluate((txt) => {
  const el = [...document.querySelectorAll('span,p,h3,li')].find((e) => e.textContent.trim().startsWith(txt) && e.children.length === 0);
  const out = []; let n = el;
  while (n && n !== document.body) { const cs = getComputedStyle(n); out.push(`${n.tagName}.${String(n.className).slice(0, 90)} | color=${cs.color} bg=${cs.backgroundColor} ink950=${cs.getPropertyValue('--color-ink-950')}`); n = n.parentElement; }
  return out.slice(0, 8);
}, process.argv[3]);
console.log(r.join('\n')); await b.close();
