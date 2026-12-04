/**
 * Funktionstests der System-Adminbereiche gegen den laufenden Dev-Server (:3000) und die Dev-Datenbank.
 * Aufruf: npx tsx tests/e2e/system-flows.e2e.ts
 * Stellt geänderte Einstellungen/Passwörter am Ende wieder her.
 */
import { chromium, type Page } from '@playwright/test';
import { startSmtp } from './smtp-mock';
import { TOTP, Secret } from 'otpauth';
import { createScriptClient } from '../../scripts/lib/prisma';
import { hashPassword } from '../../src/lib/auth/hash';

const base = process.env.BASE_URL ?? 'http://localhost:3000';
const EMAIL = process.env.ADMIN_EMAIL!;
const PASSWORD = process.env.ADMIN_PASSWORD!;
const db = createScriptClient();
let failures = 0;

function check(name: string, ok: boolean, detail = '') {
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${ok ? '' : ` – ${detail}`}`);
  if (!ok) failures++;
}

async function configureSmtp(page: Page) {
  await page.goto(base + '/admin/einstellungen?gruppe=smtp');
  await page.fill('[name="smtp.host"]', 'localhost');
  await page.fill('[name="smtp.port"]', '2599');
  await page.selectOption('[name="smtp.security"]', 'none');
  await page.fill('[name="smtp.fromAddress"]', 'noreply@test.local');
  await page.fill('[name="smtp.adminRecipient"]', 'admin-empfang@test.local');
  await page.fill('[name="smtp.password"]', 'geheim-123');
  await page.click('button:has-text("Speichern")');
  return status(page, /Einstellungen gespeichert|Keine Änderungen/);
}

async function login(page: Page, email = EMAIL, password = PASSWORD) {
  await page.goto(base + '/admin/login');
  await page.fill('input[name=email]', email);
  await page.fill('input[name=password]', password);
  await page.click('button[type=submit]');
  await page.waitForURL('**/admin', { timeout: 60000 });
}

async function status(page: Page, text: string | RegExp, timeout = 60000) {
  try {
    await page.locator('[role=status], [role=alert]').filter({ hasText: text }).first().waitFor({ timeout });
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(90000);
  await db.rateLimit.deleteMany({ where: { key: { startsWith: 'login:' } } });
  await login(page);

  /* ───── Einstellungen ───── */
  const before = await db.setting.findMany({ where: { key: { in: ['company.email', 'smtp.host', 'smtp.port', 'smtp.security', 'smtp.fromAddress', 'smtp.adminRecipient', 'marketing.enabled', 'marketing.gtmId', 'privacy.retentionInquiryMonths'] } } });
  await page.goto(base + '/admin/einstellungen?gruppe=company');
  await page.fill('[name="company.email"]', 'kein-email');
  await page.fill('[name="company.domain"]', 'ftp://bad');
  await page.click('button:has-text("Speichern")');
  check('Einstellungen: ungültige E-Mail/URL werden abgelehnt', (await status(page, 'markierten Felder')) && (await page.content()).includes('gültige E-Mail-Adresse') && (await page.content()).includes('vollständige Adresse mit https'));
  await page.fill('[name="company.email"]', 'info@test.local');
  await page.fill('[name="company.domain"]', 'http://localhost:3000/');
  await page.click('button:has-text("Speichern")');
  check('Einstellungen: gültige Eingabe wird gespeichert', await status(page, /Einstellungen gespeichert|Keine Änderungen/));
  const email = await db.setting.findUnique({ where: { key: 'company.email' } });
  const domain = await db.setting.findUnique({ where: { key: 'company.domain' } });
  check('Einstellungen: Werte normalisiert in DB', email?.value === 'info@test.local' && domain?.value === 'http://localhost:3000', JSON.stringify([email?.value, domain?.value]));
  const audit1 = await db.auditLog.findFirst({ where: { action: 'settings.saved' }, orderBy: { createdAt: 'desc' } });
  check('Einstellungen: Audit-Eintrag ohne Werte', !!audit1 && !JSON.stringify(audit1.meta).includes('info@test.local'));

  /* ───── SMTP: Fehlerpfad + Mock ───── */
  check('SMTP: Einstellungen gespeichert', await configureSmtp(page));
  const pw = await db.setting.findUnique({ where: { key: 'smtp.password' } });
  check('SMTP: Passwort verschlüsselt gespeichert', typeof pw?.value === 'string' && (pw.value as string).startsWith('v1.') && !(pw.value as string).includes('geheim'));
  await page.reload();
  check('SMTP: Passwort wird nicht angezeigt', !(await page.content()).includes('geheim-123'));
  await page.click('button:has-text("SMTP testen")');
  check('SMTP-Test: Verbindung abgelehnt wird gemeldet', await status(page, /Fehler|ECONNREFUSED/));

  const smtp = await startSmtp(2599);
  await page.fill('[name=to]', 'ziel@test.local');
  await page.click('button:has-text("SMTP testen")');
  check('SMTP-Test: Verbindung + Testmail erfolgreich', await status(page, 'Testnachricht an ziel@test.local gesendet'));
  check('SMTP-Test: Mock hat Nachricht erhalten', smtp.messages.some((m) => m.includes('ziel@test.local')), JSON.stringify(smtp.messages.map((m) => m.slice(0, 200))));
  const tested = await db.setting.findUnique({ where: { key: 'checklist.smtp_tested' } });
  check('SMTP-Test: Checklistenpunkt markiert', (tested?.value as { done?: boolean })?.done === true);

  /* ───── E-Mail-Vorlagen ───── */
  await page.goto(base + '/admin/email/inquiry_received');
  const frame = page.frameLocator('iframe[title="E-Mail-Vorschau"]');
  await frame.locator('text=Max Mustermann').first().waitFor({ timeout: 10000 });
  check('Vorlage: Live-Vorschau mit Beispieldaten', true);
  await page.fill('#f-body', 'Hallo {{unbekannt}}');
  await page.click('button:has-text("Vorlage speichern")');
  check('Vorlage: unbekannter Platzhalter wird abgelehnt', await status(page, 'Bitte prüfen') && (await page.content()).includes('Unbekannte Platzhalter'));
  await page.fill('#f-subject', 'Test-Betreff {{anfragenummer}}');
  await page.fill('#f-body', 'Hallo {{name}}\n\n{{zusammenfassung}}');
  await page.click('button:has-text("Vorlage speichern")');
  check('Vorlage: speichern', await status(page, 'Vorlage gespeichert'));
  await frame.locator('text=Hallo Max Mustermann').first().waitFor({ timeout: 10000 });
  await page.click('button:has-text("Testmail an mich senden")');
  check('Vorlage: Testmail', await status(page, `Testnachricht an ${EMAIL} gesendet`));
  check('Vorlage: Mock erhielt Testmail mit [TEST]', smtp.messages.some((m) => m.includes('[TEST] Test-Betreff')));
  await page.click('button:has-text("Auf Standard zurücksetzen")');
  await page.click('dialog[open] button:has-text("Zurücksetzen")');
  await page.waitForURL(/ok=/);
  check('Vorlage: Zurücksetzen entfernt Überschreibung', (await db.emailTemplate.count({ where: { key: 'inquiry_received' } })) === 0);

  // password_reset: Pflicht-Platzhalter
  await page.goto(base + '/admin/email/password_reset');
  await page.frameLocator('iframe[title="E-Mail-Vorschau"]').locator('text=Neues Passwort festlegen').first().waitFor({ timeout: 60000 }); // Seite ist hydriert
  await page.fill('#f-body', 'Kein Link hier');
  await page.click('button:has-text("Vorlage speichern")');
  check('Vorlage: Pflicht-Platzhalter {{link}} erzwungen', await status(page, 'Pflicht-Platzhalter fehlt'));

  /* ───── E-Mail-Protokoll + erneut senden ───── */
  await configureSmtp(page);
  const failedBefore = await db.emailLog.create({ data: { template: 'custom', toAddress: 'wiederholen@test.local', subject: 'Fehlgeschlagener Test', html: '<p>x</p>', text: 'x', status: 'FAILED', error: 'Testfehler', attempts: 1 } });
  await page.goto(base + '/admin/email/protokoll?status=FAILED');
  check('Protokoll: fehlgeschlagene Mail sichtbar', (await page.content()).includes('Fehlgeschlagener Test'));
  await page.goto(base + `/admin/email/protokoll/${failedBefore.id}`);
  await page.click('button:has-text("Erneut senden")');
  await page.click('dialog[open] button:has-text("Erneut senden")');
  await page.waitForURL(/ok=|fehler=/);
  const resent = await db.emailLog.findUnique({ where: { id: failedBefore.id } });
  check('Protokoll: erneut senden → SENT', resent?.status === 'SENT' && resent.attempts === 2, JSON.stringify([resent?.status, resent?.error]));
  check('Protokoll: Mock erhielt erneuten Versand', smtp.messages.some((m) => m.includes('wiederholen@test.local')));

  /* ───── Marketing ───── */
  // Andere Tests im Team schreiben evtl. Marketing-IDs in die gemeinsame Dev-DB: Ausgangszustand herstellen (Cache-TTL abwarten)
  await db.setting.deleteMany({ where: { key: { startsWith: 'marketing.' } } });
  await page.waitForTimeout(11000);
  await page.goto(base + '/admin/marketing');
  await page.check('[name="marketing.enabled"]');
  await page.click('button:has-text("Speichern")');
  check('Marketing: Aktivieren ohne ID abgelehnt', await status(page, 'mindestens eine ID'));
  await page.fill('[name="marketing.gtmId"]', 'GTM-falsch!');
  await page.click('button:has-text("Speichern")');
  check('Marketing: ungültiges ID-Format abgelehnt', await status(page, 'Format: GTM-'));
  check('Marketing: abgelehnte Eingabe wurde nicht gespeichert', (await db.setting.findUnique({ where: { key: 'marketing.gtmId' } })) === null);
  await page.fill('[name="marketing.gtmId"]', 'GTM-ABC1234');
  await page.click('button:has-text("Speichern")');
  check('Marketing: gültig speichern', await status(page, 'Einstellungen gespeichert'));
  await page.fill('#utm-campaign', 'Test Kampagne');
  const link = await page.inputValue('input[aria-label="Fertiger Link"]');
  check('Marketing: UTM-Link-Generator', link.includes('utm_campaign=test_kampagne') && link.includes('utm_medium=cpc'), link);

  /* ───── Einrichtung ───── */
  await page.goto(base + '/admin/einrichtung');
  const row = page.locator('li', { hasText: 'Zahlungsart' }).first();
  await row.locator('button:has-text("Bestätigen")').click();
  await row.locator('[name="value"]').fill('Überweisung');
  await row.locator('[name="done"]').check();
  await row.locator('button:has-text("Speichern")').click();
  check('Einrichtung: manuelle Bestätigung', await status(page, 'bestätigt gespeichert'));
  const rec = await db.setting.findUnique({ where: { key: 'checklist.payment' } });
  check('Einrichtung: Wert gespeichert', (rec?.value as { value?: string })?.value === 'Überweisung');

  /* ───── Sicherheit: 2FA ───── */
  await page.goto(base + '/admin/sicherheit');
  await page.click('button:has-text("2FA einrichten")');
  await page.locator('code').filter({ hasText: /^[A-Z2-7]{20,}$/ }).first().waitFor({ timeout: 10000 });
  const secret = (await page.locator('code').filter({ hasText: /^[A-Z2-7]{20,}$/ }).first().textContent())!.trim();
  await page.fill('[name=code]', '000000');
  await page.click('button:has-text("Bestätigen und aktivieren")');
  check('2FA: falscher Code abgelehnt', await status(page, 'ungültig'));
  const code = new TOTP({ issuer: 'x', label: EMAIL, secret: Secret.fromBase32(secret) }).generate();
  await page.fill('[name=code]', code);
  await page.click('button:has-text("Bestätigen und aktivieren")');
  await page.locator('text=Wiederherstellungscodes').first().waitFor({ timeout: 10000 });
  const codes = await page.locator('li.font-mono, ul.grid li').allTextContents();
  check('2FA: aktiviert, 8 Wiederherstellungscodes', codes.filter((c) => /^[a-z0-9]{4}-[a-z0-9]{4}$/.test(c.trim())).length === 8, JSON.stringify(codes));
  const u1 = await db.user.findUnique({ where: { email: EMAIL } });
  check('2FA: Geheimnis verschlüsselt, Codes gehasht', u1!.totpEnabled && u1!.totpSecretEnc!.startsWith('v1.') && u1!.recoveryCodes.every((c) => /^[a-f0-9]{64}$/.test(c)));

  // Login mit 2FA in neuem Kontext
  const ctx2 = await browser.newContext();
  const p2 = await ctx2.newPage();
  await p2.goto(base + '/admin/login');
  await p2.fill('input[name=email]', EMAIL);
  await p2.fill('input[name=password]', PASSWORD);
  await p2.click('button[type=submit]');
  await p2.waitForURL('**/admin/login/2fa');
  await p2.goto(base + '/admin/sicherheit');
  check('2FA: ohne Code kein Zugriff auf Admin', p2.url().includes('/admin/login'));
  await p2.goto(base + '/admin/login/2fa').catch(() => undefined);
  await ctx2.close();

  // 2FA deaktivieren
  await page.reload();
  await page.fill('form:has(button:has-text("2FA deaktivieren")) [name=password]', PASSWORD);
  await page.click('button:has-text("2FA deaktivieren")');
  check('2FA: deaktivieren mit Passwort', await status(page, 'deaktiviert'));
  const u2 = await db.user.findUnique({ where: { email: EMAIL } });
  check('2FA: Daten entfernt', !u2!.totpEnabled && !u2!.totpSecretEnc && u2!.recoveryCodes.length === 0);

  /* ───── Sicherheit: Passwort ändern ───── */
  await page.goto(base + '/admin/sicherheit');
  const pwForm = page.locator('form', { has: page.locator('[name=current]') });
  await pwForm.locator('[name=current]').fill('falsch');
  await pwForm.locator('[name=password]').fill('Neues-Passwort-2027!y');
  await pwForm.locator('[name=password2]').fill('Neues-Passwort-2027!y');
  await pwForm.locator('button[type=submit]').click();
  check('Passwort: falsches aktuelles Passwort abgelehnt', await status(page, 'nicht korrekt'));
  await pwForm.locator('[name=current]').fill(PASSWORD);
  await pwForm.locator('[name=password]').fill('kurz');
  await pwForm.locator('[name=password2]').fill('kurz');
  await pwForm.locator('button[type=submit]').click();
  check('Passwort: schwaches Passwort abgelehnt', await status(page, '12 Zeichen'));
  await pwForm.locator('[name=password]').fill('Neues-Passwort-2027!y');
  await pwForm.locator('[name=password2]').fill('Neues-Passwort-2027!y');
  // zweite Sitzung anlegen, die beendet werden soll
  const ctx3 = await browser.newContext();
  const p3 = await ctx3.newPage();
  p3.setDefaultTimeout(90000);
  await login(p3);
  await pwForm.locator('button[type=submit]').click();
  check('Passwort: geändert', await status(page, 'Passwort geändert'));
  await p3.goto(base + '/admin');
  check('Passwort: andere Sitzungen beendet', p3.url().includes('/admin/login'));
  await ctx3.close();
  await db.user.update({ where: { email: EMAIL }, data: { passwordHash: await hashPassword(PASSWORD), failedAttempts: 0, lockedUntil: null } });

  /* ───── Benutzer: einladen, Rolle, Sperrschutz ───── */
  await configureSmtp(page);
  await page.goto(base + '/admin/sicherheit');
  await page.fill('form:has(button:has-text("Einladen")) [name=name]', 'Redakteur Test');
  await page.fill('form:has(button:has-text("Einladen")) [name=email]', 'redakteur@test.local');
  await page.click('button:has-text("Einladen")');
  check('Benutzer: Einladung gesendet', await status(page, 'Einladung wurde an redakteur@test.local gesendet'));
  check('Benutzer: Einladungsmail im Mock', smtp.messages.some((m) => m.includes('redakteur@test.local') && m.includes('passwort-zuruecksetzen')));
  const invited = await db.user.findUnique({ where: { email: 'redakteur@test.local' } });
  check('Benutzer: Rolle Redakteur, Reset-Token vorhanden', invited?.role === 'EDITOR' && (await db.passwordResetToken.count({ where: { userId: invited!.id } })) === 1);
  await page.reload();
  const selfRow = page.locator('tr', { hasText: EMAIL });
  check('Benutzer: eigenes Konto ohne Änderungsschaltflächen', (await selfRow.locator('button').count()) === 0);
  await page.locator('tr', { hasText: 'redakteur@test.local' }).last().locator('button.btn-outline:has-text("Deaktivieren")').click();
  await page.locator('dialog[open] button:has-text("Deaktivieren")').click();
  await page.waitForURL(/ok=/);
  check('Benutzer: deaktiviert', (await db.user.findUnique({ where: { email: 'redakteur@test.local' } }))?.active === false);
  await db.user.deleteMany({ where: { email: 'redakteur@test.local' } });

  /* ───── Datenschutz: Bereinigung ───── */
  const old = new Date(Date.now() - 800 * 86_400_000);
  const recent = new Date();
  const mk = (n: string, status: 'ERLEDIGT' | 'NEU', createdAt: Date) => db.inquiry.create({ data: { requestNumber: `TEST-${n}`, companyName: n, businessType: 'RESTAURANT', contactPerson: 'T', phone: '123456', email: `${n}@t.local`, postalCode: '77886', city: 'Lauf', street: 'S 1', oilType: 'x', monthlyVolume: 'UNBEKANNT', hasContainer: 'JA', pickupPreference: 'EINMALIG', privacyAcceptedAt: createdAt, status, createdAt } });
  const iOld = await mk('ALT', 'ERLEDIGT', old);
  const iOldOpen = await mk('ALTOFFEN', 'NEU', old);
  const iRecent = await mk('NEU', 'ERLEDIGT', recent);
  await db.emailLog.create({ data: { template: 'custom', toAddress: 'alt@t.local', subject: 'TESTALT', html: '', text: '', status: 'SENT', createdAt: old } });
  await db.errorLog.create({ data: { scope: 'testalt', message: 'alt', createdAt: new Date(Date.now() - 400 * 86_400_000) } });
  await page.goto(base + '/admin/datenschutz');
  check('Datenschutz: Vorschau zählt Testdaten', (await page.locator('tr', { hasText: 'Abgeschlossene Anfragen' }).locator('td').last().textContent())?.trim() === '1');
  check('Datenschutz: Dry-Run löscht nichts', (await db.inquiry.count({ where: { requestNumber: { startsWith: 'TEST-' } } })) === 3);
  await page.click('button:has-text("Bereinigung jetzt ausführen")');
  await page.click('dialog[open] button:has-text("Jetzt löschen")');
  await page.waitForURL(/ok=/);
  const left = await db.inquiry.findMany({ where: { requestNumber: { startsWith: 'TEST-' } }, select: { id: true } });
  check('Datenschutz: nur alte erledigte Anfrage gelöscht', left.length === 2 && !left.some((l) => l.id === iOld.id) && left.some((l) => l.id === iOldOpen.id) && left.some((l) => l.id === iRecent.id));
  check('Datenschutz: alte E-Mail-/Fehlerprotokolle gelöscht', (await db.emailLog.count({ where: { subject: 'TESTALT' } })) === 0 && (await db.errorLog.count({ where: { scope: 'testalt' } })) === 0);
  check('Datenschutz: Audit-Eintrag', (await db.auditLog.count({ where: { action: 'privacy.cleanup' } })) >= 1);
  await db.inquiry.deleteMany({ where: { requestNumber: { startsWith: 'TEST-' } } });

  /* ───── Protokolle ───── */
  await page.goto(base + '/admin/protokolle?aktion=settings');
  check('Protokolle: Filter nach Aktion', (await page.content()).includes('settings.saved'));
  const csvRes = await ctx.request.get(base + '/admin/protokolle/export?typ=audit');
  const csv = await csvRes.text();
  check('Protokolle: CSV-Export', csvRes.status() === 200 && csv.includes('Zeitpunkt;Aktion') && (csvRes.headers()['content-type'] ?? '').includes('text/csv'));
  const anon = await (await browser.newContext()).request.get(base + '/admin/protokolle/export?typ=audit');
  check('Protokolle: Export ohne Anmeldung gesperrt', anon.status() === 403);

  /* ───── Aufräumen: Einstellungen wiederherstellen ───── */
  smtp.close();
  const restoreKeys = ['company.email', 'company.domain', 'smtp.host', 'smtp.port', 'smtp.security', 'smtp.fromAddress', 'smtp.adminRecipient', 'smtp.password', 'marketing.enabled', 'marketing.gtmId', 'checklist.smtp_tested', 'checklist.payment'];
  await db.setting.deleteMany({ where: { key: { in: restoreKeys } } });
  for (const s of before) await db.setting.create({ data: { key: s.key, value: s.value as never, secret: s.secret } });
  await db.emailLog.deleteMany({ where: { OR: [{ toAddress: { in: ['wiederholen@test.local', 'ziel@test.local'] } }, { subject: { startsWith: '[TEST]' } }] } });
  await browser.close();
  await db.$disconnect();
  console.log(failures ? `\n${failures} Test(s) fehlgeschlagen` : '\nAlle Systemtests bestanden');
  process.exit(failures ? 1 : 0);
}

main().catch(async (e) => {
  console.error(e);
  await db.$disconnect();
  process.exit(1);
});
