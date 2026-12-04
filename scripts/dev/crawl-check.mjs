// Entwicklungshilfe: prüft öffentliche Seiten auf horizontalen Overflow (mehrere Breiten), Konsolenfehler und tote interne Links.
// node scripts/crawl-check.mjs [/pfad ...]
import { chromium } from '@playwright/test';
const base = process.env.BASE_URL ?? 'http://localhost:3000';
const defaults = ['/', '/leistungen', '/altspeiseoel-ankauf', '/frittieroel-abholung', '/pflanzliche-fette', '/altspeiseoel-verkaufen', '/gastronomie', '/restaurants', '/hotels', '/imbisse', '/grosskuechen', '/so-funktionierts', '/einsatzgebiet', '/nachhaltigkeit', '/ueber-uns', '/faq', '/kontakt', '/angebot-anfordern', '/gibts-nicht'];
const paths = process.argv.length > 2 ? process.argv.slice(2) : defaults;
const widths = [320, 390, 768, 1024, 1440];
const browser = await chromium.launch();
const links = new Set();
let problems = 0;
for (const w of widths) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  for (const p of paths) {
    await page.goto(base + p, { waitUntil: 'networkidle' });
    const o = await page.evaluate(() => {
      const de = document.documentElement;
      const wide = [...document.querySelectorAll('body *')].filter((el) => el.getBoundingClientRect().right > de.clientWidth + 1 && getComputedStyle(el).position !== 'fixed').slice(0, 3).map((el) => el.tagName + '.' + String(el.className).slice(0, 50));
      return { over: de.scrollWidth - de.clientWidth, wide };
    });
    if (o.over > 0) { problems++; console.log(`OVERFLOW ${w}px ${p}: ${o.over}px`, o.wide.join(' | ')); }
    if (w === 1440) {
      for (const a of await page.$$eval('a[href^="/"]', (as) => as.map((a) => a.getAttribute('href')))) links.add(a.split('#')[0].split('?')[0]);
    }
  }
  const real = errors.filter((e) => !/favicon|Failed to load resource.*404/.test(e));
  if (real.length) { problems++; console.log(`KONSOLE ${w}px:`, [...new Set(real)].slice(0, 4)); }
  await ctx.close();
}
await browser.close();
for (const l of links) {
  if (!l || l.startsWith('/_next') || l.startsWith('/api')) continue;
  const r = await fetch(base + l, { redirect: 'manual' });
  if (r.status >= 400) { problems++; console.log('LINK', l, r.status); }
}
console.log(`Geprüft: ${paths.length} Seiten x ${widths.length} Breiten, ${links.size} interne Links. Probleme: ${problems}`);
