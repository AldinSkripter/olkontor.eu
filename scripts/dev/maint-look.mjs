import { chromium } from '@playwright/test';
import { execSync } from 'node:child_process';
const set = (v) => execSync(`npx tsx -e "import {createScriptClient} from './scripts/lib/prisma'; const db=createScriptClient(); db.setting.upsert({where:{key:'maintenance.enabled'},create:{key:'maintenance.enabled',value:${v}},update:{value:${v}}}).then(()=>db.\$disconnect())"`);
set(true); await new Promise((r) => setTimeout(r, 9500));
const b = await chromium.launch({ headless: false, args: ['--enable-features=WebContentsForceDark:inversion_method/cielab_based/image_behavior/none', '--force-dark-mode'] });
for (const [w, h, n] of [[1440, 900, 'desktop'], [390, 844, 'mobil']]) {
  const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: w < 600, hasTouch: w < 600, deviceScaleFactor: 2 });
  const p = await c.newPage();
  const r = await p.goto('http://localhost:3000/', { waitUntil: 'networkidle' });
  console.log(n, 'Status', r.status());
  await p.screenshot({ path: `.shots/wartung-neu-${n}.png`, fullPage: true });
  await c.close();
}
await b.close(); set(false);
