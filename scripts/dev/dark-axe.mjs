// Prüft Kontrast aller öffentlichen Seiten im Dunkelmodus (axe). Aufruf: node scripts/dev/dark-axe.mjs [breite]
import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
const base = process.env.BASE_URL ?? 'http://localhost:3001';
const w = Number(process.argv[2] ?? 390);
const PAGES = ['/', '/leistungen', '/altspeiseoel-ankauf', '/frittieroel-abholung', '/pflanzliche-fette', '/altspeiseoel-verkaufen', '/gastronomie', '/restaurants', '/hotels', '/imbisse', '/grosskuechen', '/so-funktionierts', '/einsatzgebiet', '/nachhaltigkeit', '/ueber-uns', '/faq', '/angebot-anfordern', '/kontakt', '/impressum', '/datenschutz'];
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: w, height: 900 }, colorScheme: 'dark', isMobile: w < 600 });
const p = await c.newPage();
let total = 0;
for (const path of PAGES) {
  await p.goto(base + path, { waitUntil: 'networkidle' });
  await p.addStyleTag({ content: '.reveal{opacity:1!important;transform:none!important;transition:none!important}' });
  const r = await new AxeBuilder({ page: p }).withRules(['color-contrast']).analyze();
  const nodes = r.violations.flatMap((v) => v.nodes);
  total += nodes.length;
  if (nodes.length) console.log(path, nodes.length, '→', nodes.slice(0, 3).map((n) => n.target.join(' ').slice(0, 70) + ' [' + (n.any[0]?.data?.contrastRatio ?? '?') + ']').join(' | '));
}
console.log(total === 0 ? 'Keine Kontrastverstöße im Dunkelmodus.' : `Gesamt: ${total} Kontrastverstöße`);
await b.close();
