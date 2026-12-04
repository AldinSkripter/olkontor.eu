import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const PAGES = [
  '/', '/leistungen', '/altspeiseoel-ankauf', '/frittieroel-abholung', '/pflanzliche-fette', '/altspeiseoel-verkaufen',
  '/gastronomie', '/restaurants', '/hotels', '/imbisse', '/grosskuechen', '/so-funktionierts', '/einsatzgebiet',
  '/nachhaltigkeit', '/ueber-uns', '/faq', '/angebot-anfordern', '/kontakt', '/impressum', '/datenschutz',
];
const WIDTHS = [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920];

test.describe('Responsive: kein horizontaler Überlauf', () => {
  for (const path of PAGES) {
    test(`${path} bei allen Breiten`, async ({ browser }) => {
      for (const width of WIDTHS) {
        const ctx = await browser.newContext({ viewport: { width, height: 900 } });
        const page = await ctx.newPage();
        const res = await page.goto(path, { waitUntil: 'networkidle' });
        expect(res?.status(), `${path} @${width}`).toBe(200);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, `horizontaler Überlauf ${path} @${width}px`).toBeLessThanOrEqual(0);
        await ctx.close();
      }
    });
  }
});

test.describe('Barrierefreiheit (axe, WCAG 2.x A/AA)', () => {
  for (const path of ['/', '/angebot-anfordern', '/kontakt', '/faq', '/altspeiseoel-verkaufen', '/datenschutz']) {
    test(`${path}`, async ({ page }) => {
      await page.goto(path, { waitUntil: 'networkidle' });
      await page.addStyleTag({ content: '.reveal{opacity:1!important;transform:none!important;transition:none!important}' });
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      const summary = results.violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes[0]?.target.join(' ')}`);
      expect(summary, summary.join('\n')).toEqual([]);
    });
  }
});

test.describe('Navigation Mobil', () => {
  test.use({ viewport: { width: 390, height: 800 } });

  test('Menü öffnet, sperrt Scrollen, schließt per Escape und Link', async ({ page }) => {
    await page.goto('/');
    const toggle = page.getByRole('button', { name: 'Menü öffnen' });
    await toggle.click();
    const menu = page.getByRole('dialog', { name: 'Menü' });
    await expect(menu).toBeVisible();
    expect(await page.evaluate(() => getComputedStyle(document.body).overflow)).toBe('hidden');
    // Menü liegt vollständig im Viewport und unterhalb des Headers
    const box = await menu.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(391);
    await expect(menu.getByRole('link', { name: 'Kontakt' })).toBeVisible();
    await expect(menu.getByRole('link', { name: /Angebot/ }).first()).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    expect(await page.evaluate(() => getComputedStyle(document.body).overflow)).not.toBe('hidden');
    await toggle.click();
    await menu.getByRole('link', { name: 'Kontakt' }).click();
    await expect(page).toHaveURL(/\/kontakt/);
    await expect(page.getByRole('dialog', { name: 'Menü' })).toBeHidden();
  });

  test('untere CTA-Leiste erscheint erst nach dem ersten Bildschirm (keine doppelten Buttons) und fehlt auf der Formularseite', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Anrufen', exact: true })).toHaveCount(0);
    await page.evaluate(() => window.scrollTo(0, 900));
    await expect(page.getByRole('link', { name: 'Anrufen', exact: true })).toBeVisible();
    await page.goto('/angebot-anfordern');
    await expect(page.getByRole('link', { name: 'Anrufen', exact: true })).toHaveCount(0);
  });
});

test.describe('Angebotsformular', () => {
  test('zeigt Validierungsfehler, sendet erfolgreich und verhindert Doppelsendung', async ({ page }) => {
    await page.goto('/angebot-anfordern');
    await page.waitForTimeout(2800); // Zeitschutz (Mindestdauer)
    await page.getByRole('button', { name: /Angebot anfordern/ }).last().click();
    await expect(page.getByRole('alert').first()).toBeVisible();
    await expect(page.getByText('Name des Betriebs ist erforderlich.')).toBeVisible();

    const tag = `e2e-${Date.now()}`;
    await page.getByLabel(/Name des Restaurants/).fill(`E2E ${tag}`);
    await page.getByLabel('Art des Betriebs').selectOption('RESTAURANT');
    await page.getByLabel(/Ansprechpartner/).fill('Erika Test');
    await page.getByLabel(/Telefonnummer/).fill('+49 160 8140656');
    await page.getByLabel(/E-Mail-Adresse/).fill(`${tag}@example.com`);
    await page.getByLabel(/Straße und Hausnummer/).fill('Teststraße 1');
    await page.getByLabel(/Postleitzahl/).fill('77886');
    await page.getByLabel(/^Ort/).fill('Lauf');
    await page.getByLabel('Art des Speiseöls').selectOption({ index: 1 });
    await page.getByLabel(/Geschätzte monatliche/).selectOption('V50_100');
    await page.getByText('Ja', { exact: true }).first().click();
    await page.getByText('Regelmäßige Abholung').click();
    await page.getByLabel(/Datenschutzerklärung/).check();
    const submit = page.getByRole('button', { name: /Angebot anfordern/ }).last();
    await submit.dblclick();
    await expect(page.getByRole('heading', { name: 'Vielen Dank für Ihre Anfrage.' })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText('Ihre Anfrage wurde erfolgreich übermittelt.')).toBeVisible();
  });
});

test.describe('Sicherheit', () => {
  test('Security-Header sind gesetzt', async ({ request }) => {
    const res = await request.get('/');
    const h = res.headers();
    expect(h['x-content-type-options']).toBe('nosniff');
    expect(h['x-frame-options']).toBe('DENY');
    expect(h['referrer-policy']).toBeTruthy();
    expect(h['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(h['content-security-policy']).toContain("object-src 'none'");
    expect(h['x-powered-by']).toBeUndefined();
  });

  test('Admin-Routen ohne Anmeldung werden zur Anmeldung umgeleitet', async ({ page }) => {
    for (const p of ['/admin', '/admin/anfragen', '/admin/kunden', '/admin/einstellungen']) {
      await page.goto(p);
      await expect(page).toHaveURL(/\/admin\/login/);
    }
  });

  test('Admin-Antworten sind nicht indexierbar und nicht cachebar', async ({ request }) => {
    const res = await request.get('/admin/login');
    expect(res.headers()['x-robots-tag']).toContain('noindex');
    expect(res.headers()['cache-control']).toContain('no-store');
  });

  test('geschützte Download-Endpunkte verlangen Anmeldung', async ({ request }) => {
    for (const p of ['/api/admin/media', '/api/admin/kunden/export', '/api/admin/abholungen/export']) {
      const res = await request.get(p, { maxRedirects: 0 });
      expect([401, 403, 404, 405, 307, 308]).toContain(res.status());
    }
  });
});

test.describe('SEO-Grundlagen', () => {
  test('robots.txt, sitemap.xml, 404', async ({ request, page }) => {
    const robots = await request.get('/robots.txt');
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toContain('Disallow: /admin');
    const sm = await request.get('/sitemap.xml');
    expect(sm.status()).toBe(200);
    const xml = await sm.text();
    expect(xml).toContain('<urlset');
    expect(xml).not.toContain('/admin');
    const nf = await page.goto('/gibt-es-nicht');
    expect(nf?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('jede Seite hat genau eine H1, Title, Description und Canonical', async ({ page }) => {
    for (const path of PAGES) {
      await page.goto(path);
      await expect(page.locator('h1'), path).toHaveCount(1);
      expect((await page.title()).length, `title ${path}`).toBeGreaterThan(10);
      expect(await page.locator('meta[name=description]').getAttribute('content'), `description ${path}`).toBeTruthy();
      expect(await page.locator('link[rel=canonical]').getAttribute('href'), `canonical ${path}`).toContain(path === '/' ? '' : path);
    }
  });
});

test.describe('Dunkelmodus des Geräts (eigenes dunkles Schema, keine erzwungene Abdunklung)', () => {
  test.use({ colorScheme: 'dark', viewport: { width: 390, height: 844 } });
  for (const path of ['/', '/altspeiseoel-ankauf', '/pflanzliche-fette', '/imbisse', '/angebot-anfordern', '/kontakt', '/faq', '/impressum']) {
    test(`${path}: ausreichender Kontrast`, async ({ page }) => {
      await page.goto(path, { waitUntil: 'networkidle' });
      await page.addStyleTag({ content: '.reveal{opacity:1!important;transform:none!important;transition:none!important}' });
      const results = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
      const summary = results.violations.flatMap((v) => v.nodes.map((n) => `${n.target.join(' ')}: ${n.any[0]?.message ?? ''}`));
      expect(summary, summary.join('\n')).toEqual([]);
    });
  }

  test('Seite ist im Dunkelmodus dunkel gestaltet und überläuft nicht', async ({ page }) => {
    await page.goto('/leistungen');
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bg).toBe('rgb(23, 22, 21)');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
});
