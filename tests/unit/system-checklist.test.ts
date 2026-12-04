import { beforeAll, describe, expect, it } from 'vitest';

process.env.DATABASE_URL ??= 'postgresql://x:y@localhost:1/x';
process.env.APP_SECRET ??= 'unit-test-secret-unit-test-secret-1234';

type C = typeof import('@/lib/services/checklist');
let c: C;
let company: import('@/lib/settings').Company;

beforeAll(async () => {
  c = await import('@/lib/services/checklist');
  company = {
    name: 'Öl-Kontor', street: 'Steinmauerweg 8', postalCode: '77886', city: 'Lauf', country: 'Deutschland', phone: '+49 160 8140656', phoneHref: 'tel:+491608140656', email: '', tagline: '', siteUrl: '',
    offerIsFree: false, openingHours: '', visitable: false, ownerName: '', legalForm: '', vatId: '', taxNumber: '', smallBusiness: false, registerCourt: '', registerNumber: '', responsiblePerson: '', permits: '', hostingProvider: '',
    googleBusinessUrl: '', serviceAreaOnly: true, mapsEnabled: false, mapsEmbedUrl: '', googleVerification: '', bingVerification: '', documentNote: '',
  } as unknown as import('@/lib/settings').Company; // weitere Felder sind für die Checkliste unerheblich
});

const ctx = (over: Partial<import('@/lib/services/checklist').ChecklistContext> = {}) => ({
  company,
  settings: {},
  confirmedCities: 0,
  publishedOilTypes: 7,
  adminsWithTotp: 0,
  heroPhotoSet: false,
  smtpConfigured: false,
  smtpTested: false,
  marketingConfigured: false,
  ...over,
});

describe('Einrichtungs-Checkliste', () => {
  it('startet mit offenen Punkten', () => {
    const items = c.evaluateChecklist(ctx(), {});
    const s = c.summarizeChecklist(items);
    expect(s.done).toBe(0);
    expect(s.readyToPublish).toBe(false);
    expect(s.requiredTotal).toBeGreaterThan(10);
  });

  it('erkennt automatisch erledigte Punkte', () => {
    const items = c.evaluateChecklist(ctx({ company: { ...company, ownerName: 'Max', email: 'a@b.de', siteUrl: 'https://x.de', legalForm: 'Einzelunternehmen', vatId: 'DE1' }, confirmedCities: 2, adminsWithTotp: 1 }), {});
    const done = Object.fromEntries(items.map((i) => [i.id, i.done]));
    expect(done).toMatchObject({ owner: true, email: true, domain: true, legal_form: true, areas: true, twofa: true, smtp: false });
    expect(items.find((i) => i.id === 'owner')!.source).toBe('auto');
  });

  it('Rechtsform allein genügt nicht ohne Steuerangabe', () => {
    const items = c.evaluateChecklist(ctx({ company: { ...company, legalForm: 'Einzelunternehmen' } }), {});
    expect(items.find((i) => i.id === 'legal_form')!.done).toBe(false);
    const ok = c.evaluateChecklist(ctx({ company: { ...company, legalForm: 'Einzelunternehmen', smallBusiness: true } }), {});
    expect(ok.find((i) => i.id === 'legal_form')!.done).toBe(true);
  });

  it('SMTP zählt erst nach erfolgreichem Test', () => {
    expect(c.evaluateChecklist(ctx({ smtpConfigured: true }), {}).find((i) => i.id === 'smtp')!.done).toBe(false);
    expect(c.evaluateChecklist(ctx({ smtpConfigured: true, smtpTested: true }), {}).find((i) => i.id === 'smtp')!.done).toBe(true);
  });

  it('manuelle Bestätigung mit Wert und Notiz', () => {
    const items = c.evaluateChecklist(ctx(), { payment: { done: true, value: 'Überweisung', note: 'n' } });
    const p = items.find((i) => i.id === 'payment')!;
    expect(p).toMatchObject({ done: true, source: 'manual', value: 'Überweisung', note: 'n' });
  });

  it('nur automatische Punkte lassen sich nicht manuell bestätigen', () => {
    const items = c.evaluateChecklist(ctx(), { owner: { done: true } });
    expect(items.find((i) => i.id === 'owner')!.done).toBe(false);
  });

  it('Fortschritt: Prozent und „bereit zur Veröffentlichung“', () => {
    const all: Record<string, { done: boolean }> = {};
    for (const d of c.CHECKLIST) if (d.manual) all[d.id] = { done: true };
    const items = c.evaluateChecklist(
      ctx({ company: { ...company, ownerName: 'Max', email: 'a@b.de', siteUrl: 'https://x.de', legalForm: 'E', vatId: 'DE1' }, confirmedCities: 1, adminsWithTotp: 1, smtpConfigured: true, smtpTested: true }),
      all,
    );
    const s = c.summarizeChecklist(items);
    expect(s.requiredDone).toBe(s.requiredTotal);
    expect(s.readyToPublish).toBe(true);
    expect(s.requiredPercent).toBe(100);
  });

  it('Ids sind eindeutig und jeder Punkt ist erkennbar oder bestätigbar', () => {
    const ids = c.CHECKLIST.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const d of c.CHECKLIST) expect(d.auto || d.manual).toBeTruthy();
  });
});
