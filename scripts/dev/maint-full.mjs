// Prüft den Wartungsmodus Ende-zu-Ende über die echte Admin-Oberfläche.
// Aufruf: ADMIN_EMAIL=… ADMIN_PASSWORD=… node scripts/dev/maint-full.mjs
import { chromium } from '@playwright/test';
const base = process.env.BASE_URL ?? 'http://localhost:3000';
const PATHS = ['/', '/leistungen', '/altspeiseoel-ankauf', '/frittieroel-abholung', '/pflanzliche-fette', '/altspeiseoel-verkaufen', '/gastronomie', '/restaurants', '/hotels', '/imbisse', '/grosskuechen', '/so-funktionierts', '/einsatzgebiet', '/nachhaltigkeit', '/ueber-uns', '/faq', '/angebot-anfordern', '/kontakt', '/einsatzgebiet/achern', '/irgendwas-unbekanntes'];
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.goto(base + '/admin/login');
await page.fill('input[name=email]', process.env.ADMIN_EMAIL); await page.fill('input[name=password]', process.env.ADMIN_PASSWORD);
await page.click('button[type=submit]'); await page.waitForURL('**/admin');
await page.goto(base + '/admin/wartung');
const box = page.locator('input[name=enabled]');
if (!(await box.isChecked())) await box.check();
await page.getByRole('button', { name: 'Speichern' }).click();
await page.getByText('Wartungsmodus ist AKTIV').first().waitFor();
console.log('Admin-Oberfläche: Wartungsmodus aktiviert');
await new Promise((r) => setTimeout(r, 9000)); // Proxy-Cache

let bad = 0;
const check = async (label, fn) => { const r = await fn(); console.log(r.ok ? '  ✔' : '  ✘', label, r.info); if (!r.ok) bad++; };
console.log('Anonyme Besucher:');
for (const p of PATHS) await check(p, async () => { const r = await fetch(base + p); const t = await r.text(); return { ok: r.status === 503 && t.includes('Wartungsarbeiten') && !t.includes('Angebot anfordern</a>'), info: r.status }; });
await check('POST /api/inquiries', async () => { const r = await fetch(base + '/api/inquiries', { method: 'POST', headers: { 'content-type': 'application/json', origin: base }, body: '{}' }); return { ok: r.status === 503, info: r.status }; });
await check('POST /api/contact', async () => { const r = await fetch(base + '/api/contact', { method: 'POST', headers: { 'content-type': 'application/json', origin: base }, body: '{}' }); return { ok: r.status === 503, info: r.status }; });
console.log('Gefälschte Cookies:');
for (const c of ['ok_session=abc', 'ok_session=' + 'a'.repeat(43), '__Host-ok_session=' + 'b'.repeat(43)]) await check(c.slice(0, 30) + '…', async () => { const r = await fetch(base + '/', { headers: { cookie: c } }); return { ok: r.status === 503, info: r.status }; });
console.log('Weiterhin erreichbar (bewusst):');
for (const p of ['/impressum', '/datenschutz', '/wartung', '/admin/login', '/robots.txt']) await check(p, async () => { const r = await fetch(base + p); return { ok: r.status === 200 || (p === '/wartung' && r.status === 200), info: r.status }; });
console.log('Angemeldeter Admin:');
const r = await page.goto(base + '/'); await check('/ als Admin sieht die echte Website', async () => ({ ok: r.status() === 200 && (await page.locator('h1').first().textContent()).includes('Altspeiseöl'), info: r.status() }));
await page.screenshot({ path: '.shots/maint-admin-view.png' });

await page.goto(base + '/admin/wartung');
await page.locator('input[name=enabled]').uncheck();
await page.getByRole('button', { name: 'Speichern' }).click();
await page.getByText('Wartungsmodus ist aus').first().waitFor();
await new Promise((r) => setTimeout(r, 9000));
await check('Nach dem Ausschalten: / öffentlich wieder erreichbar', async () => { const x = await fetch(base + '/'); return { ok: x.status === 200, info: x.status }; });
await browser.close();
console.log(bad === 0 ? '\nALLES BESTANDEN' : `\n${bad} PRÜFUNG(EN) FEHLGESCHLAGEN`);
process.exit(bad === 0 ? 0 : 1);
