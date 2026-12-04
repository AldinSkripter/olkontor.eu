import { chromium } from '@playwright/test';
const base = 'http://localhost:3000';
const set = async (v) => {
  const { execSync } = await import('node:child_process');
  execSync(`npx tsx -e "import {createScriptClient} from './scripts/lib/prisma'; const db=createScriptClient(); db.setting.upsert({where:{key:'maintenance.enabled'},create:{key:'maintenance.enabled',value:${v}},update:{value:${v}}}).then(()=>db.\$disconnect())"`, { stdio: 'inherit' });
  await new Promise((r) => setTimeout(r, 9000)); // Proxy-Cache (8 s)
};
await set(true);
const r1 = await fetch(base + '/'); console.log('/ ohne Login:', r1.status, r1.headers.get('retry-after'), (await r1.text()).includes('Wartungsarbeiten'));
const r2 = await fetch(base + '/impressum'); console.log('/impressum:', r2.status);
const r3 = await fetch(base + '/api/contact', { method: 'POST', headers: { 'content-type': 'application/json', origin: base }, body: '{}' }); console.log('API Kontakt:', r3.status);
const r4 = await fetch(base + '/admin/login'); console.log('/admin/login:', r4.status);
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.goto(base + '/wartung'); await page.screenshot({ path: '.shots/wartung-1440.png' });
await page.setViewportSize({ width: 390, height: 800 }); await page.screenshot({ path: '.shots/wartung-390.png', fullPage: true });
await page.setViewportSize({ width: 1440, height: 900 });
await page.goto(base + '/admin/login');
await page.fill('input[name=email]', process.env.ADMIN_EMAIL); await page.fill('input[name=password]', process.env.ADMIN_PASSWORD); await page.click('button[type=submit]');
await page.waitForURL('**/admin');
const resp = await page.goto(base + '/'); console.log('/ mit Login:', resp.status(), (await page.locator('h1').first().textContent()).slice(0, 40));
await browser.close();
await set(false);
const r5 = await fetch(base + '/'); console.log('/ nach Abschalten:', r5.status);
