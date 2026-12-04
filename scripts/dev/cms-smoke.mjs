// Entwicklungs-Smoke-Test für das Admin-CMS (Inhalte, Medien, Auslieferung). Voraussetzung: Dev-Server auf :3000, Admin-Benutzer.
// node scripts/cms-smoke.mjs
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const base = process.env.BASE_URL ?? 'http://localhost:3000';
const email = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;
const results = [];
const check = (name, ok, extra = '') => {
  results.push(ok);
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${extra ? ' – ' + extra : ''}`);
};

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.goto(base + '/admin/login');
await page.fill('input[name=email]', email);
await page.fill('input[name=password]', password);
await page.click('button[type=submit]');
await page.waitForURL('**/admin');

// ── Inhalte: Entwurf → Vorschau → Veröffentlichen ──
const marker = `Testtitel ${Date.now()}`;
await page.goto(base + '/admin/inhalte/home.hero', { waitUntil: 'networkidle' });
const head = page.getByLabel('Hauptüberschrift');
const original = await head.inputValue();
await head.fill(`Ihr Altspeiseöl ist **${marker}**`);
await page.getByRole('button', { name: 'Entwurf speichern' }).click();
await page.getByText('Entwurf gespeichert').waitFor();
check('Entwurf speichern', true);
const publicCtx = await browser.newContext();
const pub = await publicCtx.newPage();
await pub.goto(base + '/');
check('Entwurf nicht öffentlich sichtbar', !(await pub.content()).includes(marker));
await page.goto(base + '/api/preview/enable?path=/');
check('Vorschau zeigt Entwurf', (await page.content()).includes(marker));
await page.goto(base + '/api/preview/disable');
await page.goto(base + '/admin/inhalte/home.hero', { waitUntil: 'networkidle' });
await page.getByRole('button', { name: /Speichern & veröffentlichen/ }).click();
await page.getByText('Gespeichert und veröffentlicht').waitFor();
await pub.goto(base + '/');
check('Veröffentlicht → öffentliche Seite zeigt Änderung', (await pub.content()).includes(marker));
// zurücksetzen
await page.goto(base + '/admin/inhalte/home.hero', { waitUntil: 'networkidle' });
page.once('dialog', (d) => d.accept());
await page.getByRole('button', { name: 'Auf Standard zurücksetzen' }).click();
await page.getByText('Auf Standardtexte zurückgesetzt').waitFor();
await pub.goto(base + '/');
check('Zurücksetzen entfernt Änderung', !(await pub.content()).includes(marker) && original.includes('mehr wert'));

// ── Sicherheit: ungültiger Link in Navigation ──
await page.goto(base + '/admin/inhalte/global.nav', { waitUntil: 'networkidle' });
await page.locator('input[id$="-0-href"]').first().fill('javascript:alert(1)');
await page.getByRole('button', { name: 'Entwurf speichern' }).click();
await page.getByText(/nur interne Pfade/i).first().waitFor();
check('javascript:-Link wird abgelehnt', true);

// ── Medien: Uploads ──
const upload = async (buf, name, type) => {
  const r = await ctx.request.post(base + '/api/admin/media', {
    headers: { origin: base },
    multipart: { file: { name, mimeType: type, buffer: buf } },
  });
  return { status: r.status(), body: await r.json().catch(() => ({})) };
};
const exif = { IFD0: { Copyright: 'Test' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '48/1 0/1 0/1' } };
const big = await sharp({ create: { width: 3000, height: 2000, channels: 3, background: '#d4a017' } }).jpeg().withExif(exif).toBuffer();
const up = await upload(big, 'Mein Foto ../../x.jpg', 'image/jpeg');
check('JPEG-Upload', up.status === 200 && up.body.ok, JSON.stringify(up.body).slice(0, 120));
const ref = up.body.ref;
const url = up.body.url;
const get = await ctx.request.get(base + url);
check('Variante wird ausgeliefert', get.status() === 200 && get.headers()['content-type'] === 'image/webp', `${get.status()} ${get.headers()['cache-control']}`);
check('Sicherheitsheader', get.headers()['x-content-type-options'] === 'nosniff');
const etag = get.headers()['etag'];
const g304 = await ctx.request.get(base + url, { headers: { 'if-none-match': etag } });
check('ETag → 304', g304.status() === 304);
const origName = url.replace(/-\d+\.webp$/, '.jpg');
const orig = await ctx.request.get(base + origName);
const meta = await sharp(await orig.body()).metadata();
check('Original ≤ 2560 px, ohne EXIF/GPS', orig.status() === 200 && meta.width === 2560 && !meta.exif, `w=${meta.width} exif=${!!meta.exif}`);

const fake = await upload(Buffer.from('<?php echo 1; ?>'.padEnd(64, ' ')), 'shell.jpg', 'image/jpeg');
check('Fake-Endung (PHP als JPG) abgelehnt', fake.status === 422, fake.body.error);
const svg = await upload(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'.padEnd(80, ' ')), 'x.svg', 'image/svg+xml');
check('SVG mit Script abgelehnt', svg.status === 422, svg.body.error);
const huge = await upload(Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(9.5 * 1024 * 1024)]), 'riesig.jpg', 'image/jpeg');
check('Zu große Datei abgelehnt', huge.status === 413 || huge.status === 422, `${huge.status} ${huge.body.error ?? ''}`);
const broken = await upload(Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200, 1)]), 'kaputt.jpg', 'image/jpeg');
check('Beschädigtes Bild abgelehnt', broken.status === 422, broken.body.error);
const anon = await browser.newContext();
const noauth = await anon.request.post(base + '/api/admin/media', { headers: { origin: base }, multipart: { file: { name: 'a.jpg', mimeType: 'image/jpeg', buffer: big } } });
check('Upload ohne Anmeldung → 401', noauth.status() === 401);
const csrf = await ctx.request.post(base + '/api/admin/media', { headers: { origin: 'https://evil.example' }, multipart: { file: { name: 'a.jpg', mimeType: 'image/jpeg', buffer: big } } });
check('Upload mit fremdem Origin → 403', csrf.status() === 403);

// ── Pfadtraversal ──
const id = (url.match(/media\/([0-9a-f-]{36})/) ?? [])[1];
for (const bad of [`/media/..%2F..%2F.env`, `/media/${id}.jpg%00.png`, `/media/%2e%2e/package.json`, `/media/${id}.svg`, `/media/${id}.jpg/x`, `/media/..\\..\\.env`]) {
  const r = await ctx.request.get(base + bad);
  check(`Traversal ${bad} nicht ausgeliefert`, [400, 404].includes(r.status()), String(r.status()));
}
const pdfOk = await upload(Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF'), 'doc.pdf', 'application/pdf');
const pdfGet = await ctx.request.get(base + pdfOk.body.url);
check('PDF-Upload und -Auslieferung', pdfOk.status === 200 && pdfGet.headers()['content-type'] === 'application/pdf', JSON.stringify(pdfOk.body).slice(0, 100));

// ── Medien-Seite, Alt-Text, Picker, Löschen ──
await page.goto(base + '/admin/medien', { waitUntil: 'networkidle' });
await page.screenshot({ path: '.shots/cms-medien-1440.png', fullPage: true });
await page.goto(base + '/admin/medien/' + ref.slice(2), { waitUntil: 'networkidle' });
await page.getByLabel('Beschreibung des Bildes').fill('Testbild goldene Fläche');
await page.getByRole('button', { name: 'Alt-Text speichern' }).click();
await page.getByText('Alt-Text gespeichert').waitFor();
check('Alt-Text speichern', true);

// Medienauswahl im Inhalts-Editor
await page.goto(base + '/admin/inhalte/global.brand', { waitUntil: 'networkidle' });
await page.getByRole('button', { name: 'Bild wählen' }).first().click();
await page.locator('dialog[open] button:has(img)').first().click();
await page.getByRole('button', { name: 'Speichern & veröffentlichen' }).click();
await page.getByText('Gespeichert und veröffentlicht').waitFor();
check('Bild aus Mediathek gewählt und veröffentlicht', true);
await page.goto(base + '/admin/medien/' + ref.slice(2), { waitUntil: 'networkidle' });
check('Verwendung wird angezeigt', (await page.content()).includes('Marke'));
await page.getByRole('button', { name: 'Medium löschen' }).click();
await page.locator('dialog[open]').getByRole('button', { name: 'Endgültig löschen' }).click();
await page.waitForURL(/\/admin\/medien\?ok=/);
const gone = await ctx.request.get(base + url);
check('Gelöschtes Medium → 404', gone.status() === 404);
// Referenz wurde entfernt
const brand = await page.goto(base + '/admin/inhalte/global.brand', { waitUntil: 'networkidle' });
check('Referenz nach Löschen entfernt', brand?.status() === 200 && !(await page.content()).includes('m:' + ref.slice(2)));
await page.goto(base + '/admin/inhalte/global.brand');
page.once('dialog', (d) => d.accept());
await page.getByRole('button', { name: 'Auf Standard zurücksetzen' }).click().catch(() => undefined);

console.log(`\n${results.filter(Boolean).length}/${results.length} bestanden`);
await browser.close();
process.exit(results.every(Boolean) ? 0 : 1);
