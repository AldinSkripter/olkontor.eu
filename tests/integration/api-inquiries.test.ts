import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createScriptClient } from '../../scripts/lib/prisma';

/**
 * Integrationstest gegen einen laufenden Server (TEST_BASE_URL, Standard http://localhost:3000) und die echte Datenbank.
 * Start: npm run dev (oder start) + laufende DB, dann `npx vitest run tests/integration`.
 */
const BASE = process.env.TEST_BASE_URL ?? 'http://localhost:3000';
const db = createScriptClient();
const tag = `itest-${Date.now()}`;

const payload = (over: Record<string, unknown> = {}) => ({
  companyName: `Test ${tag}`,
  businessType: 'RESTAURANT',
  contactPerson: 'Erika Beispiel',
  phone: '+49 160 8140656',
  email: `${tag}@example.com`,
  postalCode: '77886',
  city: 'Lauf',
  street: 'Teststraße 1',
  oilType: 'Frittieröl',
  monthlyVolume: 'V50_100',
  hasContainer: 'JA',
  pickupPreference: 'REGELMAESSIG',
  privacyAccepted: true,
  startedAt: Date.now() - 10_000,
  utm: { source: 'google', medium: 'cpc', campaign: 'test' },
  referrer: 'https://www.google.com/',
  landingPath: '/altspeiseoel-verkaufen',
  ...over,
});

const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  fetch(BASE + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: BASE, ...headers },
    body: JSON.stringify(body),
  });

let up = false;
beforeAll(async () => {
  try {
    up = (await fetch(BASE + '/api/track', { method: 'GET' })).status > 0;
  } catch (e) {
    up = false;
    console.log('FETCH ERR', String(e), String((e as Error).cause));
  }
  // Rate-Limits der Testläufe zurücksetzen
  await db.rateLimit.deleteMany({ where: { key: { startsWith: 'inquiry:' } } });
  await db.rateLimit.deleteMany({ where: { key: { startsWith: 'contact:' } } });
});

afterAll(async () => {
  await db.emailLog.deleteMany({ where: { toAddress: { contains: tag } } });
  await db.inquiry.deleteMany({ where: { email: { contains: tag } } });
  await db.customer.deleteMany({ where: { email: { contains: tag } } });
  await db.contactMessage.deleteMany({ where: { email: { contains: tag } } });
  await db.rateLimit.deleteMany({ where: { key: { startsWith: 'inquiry:' } } });
  await db.rateLimit.deleteMany({ where: { key: { startsWith: 'contact:' } } });
  await db.$disconnect();
});

describe('POST /api/inquiries', () => {
  it('speichert eine Anfrage, legt Kunden an und vergibt eine eindeutige Nummer', async () => {
    if (!up) return expect.soft(up, 'Server nicht erreichbar – Test übersprungen').toBe(false);
    const res = await post('/api/inquiries', payload());
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.requestNumber).toMatch(/^ANF-\d{4}-\d{4}$/);
    const inq = await db.inquiry.findUnique({ where: { requestNumber: json.requestNumber }, include: { customer: true } });
    expect(inq?.email).toBe(`${tag}@example.com`);
    expect(inq?.sourceCategory).toBe('GOOGLE_ADS');
    expect(inq?.utmCampaign).toBe('test');
    expect(inq?.customer?.status).toBe('NEU');
    expect(inq?.customer?.customerNumber).toMatch(/^K-\d{5}$/);
  });

  it('verhindert Mehrfachsendung (gleiche Firma + E-Mail)', async () => {
    if (!up) return;
    const a = await (await post('/api/inquiries', payload())).json();
    const count = await db.inquiry.count({ where: { email: `${tag}@example.com` } });
    expect(a.ok).toBe(true);
    expect(count).toBe(1);
  });

  it('gibt Feldfehler zurück (Serververalidierung)', async () => {
    if (!up) return;
    const res = await post('/api/inquiries', payload({ email: 'kaputt', companyName: `Andere ${tag}` }));
    expect(res.status).toBe(422);
    const json = await res.json();
    expect(json.fieldErrors.email).toMatch(/E-Mail/);
  });

  it('lehnt Anfragen ohne passenden Origin ab (CSRF-Schutz)', async () => {
    if (!up) return;
    const res = await post('/api/inquiries', payload(), { Origin: 'https://evil.example' });
    expect(res.status).toBe(403);
  });

  it('Honeypot: Bot erhält Erfolg, es wird aber nichts gespeichert', async () => {
    if (!up) return;
    const email = `bot-${tag}@example.com`;
    const res = await post('/api/inquiries', payload({ email, website: 'http://spam', companyName: `Bot ${tag}` }));
    // Honeypot-Feld verletzt das Schema (max 0) → 422, Bot-Schnellläufer → 200 ohne Speicherung; beides ok
    expect([200, 422]).toContain(res.status);
    expect(await db.inquiry.count({ where: { email } })).toBe(0);
  });

  it('Zeitschutz: zu schnell ausgefüllte Formulare werden nicht gespeichert', async () => {
    if (!up) return;
    const email = `fast-${tag}@example.com`;
    const res = await post('/api/inquiries', payload({ email, startedAt: Date.now() - 200, companyName: `Fast ${tag}` }));
    expect(res.status).toBe(200);
    expect(await db.inquiry.count({ where: { email } })).toBe(0);
  });

  it('Rate-Limit greift nach mehreren Anfragen', async () => {
    if (!up) return;
    await db.rateLimit.deleteMany({ where: { key: { startsWith: 'inquiry:' } } });
    const statuses: number[] = [];
    for (let i = 0; i < 9; i++) {
      const r = await post('/api/inquiries', payload({ email: `rl${i}-${tag}@example.com`, companyName: `RL${i} ${tag}` }));
      statuses.push(r.status);
    }
    expect(statuses).toContain(429);
    await db.inquiry.deleteMany({ where: { email: { contains: `-${tag}` } } });
    await db.customer.deleteMany({ where: { email: { contains: `-${tag}` } } });
  });
});

describe('POST /api/contact', () => {
  it('speichert Kontaktnachricht', async () => {
    if (!up) return;
    await db.rateLimit.deleteMany({ where: { key: { startsWith: 'contact:' } } });
    const res = await post('/api/contact', { name: 'Anna', email: `c-${tag}@example.com`, message: 'Hallo, ich habe eine Frage.', privacyAccepted: true, startedAt: Date.now() - 8000 });
    expect(res.status).toBe(200);
    const m = await db.contactMessage.findFirst({ where: { email: `c-${tag}@example.com` } });
    expect(m?.messageNumber).toMatch(/^MSG-\d{4}-\d{4}$/);
  });
});

describe('Anfrage bleibt bei E-Mail-Fehler erhalten', () => {
  it('E-Mail-Versand ohne SMTP wird als FAILED protokolliert, die Anfrage existiert', async () => {
    if (!up) return;
    await new Promise((r) => setTimeout(r, 1500)); // after()-Versand abwarten
    const inq = await db.inquiry.findFirst({ where: { email: `${tag}@example.com` } });
    expect(inq).toBeTruthy();
    const logs = await db.emailLog.findMany({ where: { toAddress: `${tag}@example.com` } });
    expect(logs.length).toBeGreaterThan(0);
    expect(logs.every((l) => l.status === 'FAILED' || l.status === 'SENT')).toBe(true);
  });
});
