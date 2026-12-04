import { chromium } from '@playwright/test';
import { execSync } from 'node:child_process';
const set = (v) => execSync(`npx tsx -e "import {createScriptClient} from './scripts/lib/prisma'; const db=createScriptClient(); db.setting.upsert({where:{key:'maintenance.enabled'},create:{key:'maintenance.enabled',value:${v}},update:{value:${v}}}).then(()=>db.\$disconnect())"`);
set(true); await new Promise((r) => setTimeout(r, 9500));
const b = await chromium.launch(); const errors = [];
for (const [w, h] of [[1440, 900], [390, 800]]) {
  const c = await b.newContext({ viewport: { width: w, height: h } }); const p = await c.newPage();
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 160)));
  const r = await p.goto('http://localhost:3000/leistungen', { waitUntil: 'networkidle' });
  console.log(w, 'Status', r.status(), 'URL bleibt', p.url());
  await p.screenshot({ path: `.shots/maint-anon-${w}.png`, fullPage: w < 600 });
  await c.close();
}
await b.close(); set(false);
console.log('Konsolenfehler:', errors.length ? errors : 'keine');
