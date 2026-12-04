import { beforeAll, describe, expect, it } from 'vitest';

process.env.DATABASE_URL ??= 'postgresql://x:y@localhost:1/x';
process.env.APP_SECRET ??= 'unit-test-secret-unit-test-secret-1234';

type Mod = typeof import('@/lib/services/settings-admin');
let m: Mod;
let defs: typeof import('@/lib/settings-defs');

beforeAll(async () => {
  m = await import('@/lib/services/settings-admin');
  defs = await import('@/lib/settings-defs');
});

const def = (key: string) => defs.SETTING_BY_KEY.get(key)!;

describe('isAllowedUrl', () => {
  it('erlaubt https und lokales http', () => {
    expect(m.isAllowedUrl('https://www.beispiel.de')).toBe(true);
    expect(m.isAllowedUrl('http://localhost:3000')).toBe(true);
  });
  it('lehnt andere Protokolle und unvollständige Angaben ab', () => {
    expect(m.isAllowedUrl('http://beispiel.de')).toBe(false);
    expect(m.isAllowedUrl('ftp://beispiel.de')).toBe(false);
    expect(m.isAllowedUrl('javascript:alert(1)')).toBe(false);
    expect(m.isAllowedUrl('beispiel.de')).toBe(false);
  });
});

describe('validateSettingInput', () => {
  it('normalisiert die Domain auf die Origin ohne Schrägstrich', () => {
    expect(m.validateSettingInput(def('company.domain'), 'https://www.beispiel.de/')).toEqual({ value: 'https://www.beispiel.de' });
  });
  it('lehnt Domain mit Pfad ab', () => {
    expect(m.validateSettingInput(def('company.domain'), 'https://www.beispiel.de/pfad').error).toBeTruthy();
  });
  it('validiert E-Mail-Adressen (klein geschrieben, leer erlaubt)', () => {
    expect(m.validateSettingInput(def('company.email'), ' Info@Beispiel.DE ')).toEqual({ value: 'info@beispiel.de' });
    expect(m.validateSettingInput(def('company.email'), 'kein-email').error).toBeTruthy();
    expect(m.validateSettingInput(def('company.email'), '')).toEqual({ remove: true });
  });
  it('verlangt Pflichtfelder', () => {
    expect(m.validateSettingInput(def('company.name'), '  ').error).toMatch(/erforderlich/);
  });
  it('prüft Telefon-Link und Postleitzahl', () => {
    expect(m.validateSettingInput(def('company.phoneHref'), 'tel:+491608140656').value).toBe('tel:+491608140656');
    expect(m.validateSettingInput(def('company.phoneHref'), 'https://x.de').error).toBeTruthy();
    expect(m.validateSettingInput(def('company.postalCode'), '7788').error).toBeTruthy();
    expect(m.validateSettingInput(def('company.postalCode'), '77886').value).toBe('77886');
  });
  it('prüft Zahlenbereiche', () => {
    expect(m.validateSettingInput(def('smtp.port'), '587').value).toBe(587);
    expect(m.validateSettingInput(def('smtp.port'), '70000').error).toBeTruthy();
    expect(m.validateSettingInput(def('smtp.port'), '5.5').error).toBeTruthy();
    expect(m.validateSettingInput(def('privacy.retentionAuditDays'), '10').error).toBeTruthy();
  });
  it('prüft Auswahlfelder', () => {
    expect(m.validateSettingInput(def('smtp.security'), 'ssl').value).toBe('ssl');
    expect(m.validateSettingInput(def('smtp.security'), 'foo').error).toBeTruthy();
  });
  it('Checkbox: nicht gesendet = false', () => {
    expect(m.validateSettingInput(def('marketing.enabled'), undefined)).toEqual({ value: false });
    expect(m.validateSettingInput(def('marketing.enabled'), 'on')).toEqual({ value: true });
  });
  it('Passwort: leer/__SET__ = unverändert, Löschen explizit', () => {
    expect(m.validateSettingInput(def('smtp.password'), '')).toEqual({ skip: true });
    expect(m.validateSettingInput(def('smtp.password'), '__SET__')).toEqual({ skip: true });
    expect(m.validateSettingInput(def('smtp.password'), '', { clear: true })).toEqual({ remove: true });
    expect(m.validateSettingInput(def('smtp.password'), 'geheim')).toEqual({ value: 'geheim' });
  });
  it('prüft Marketing-IDs gegen ihr Format', () => {
    expect(m.validateSettingInput(def('marketing.gtmId'), 'GTM-ABC1234').value).toBe('GTM-ABC1234');
    expect(m.validateSettingInput(def('marketing.gtmId'), '<script>').error).toBeTruthy();
    expect(m.validateSettingInput(def('marketing.ga4Id'), 'G-ABCDEF1234').value).toBe('G-ABCDEF1234');
    expect(m.validateSettingInput(def('marketing.adsId'), 'AW-123456789').value).toBe('AW-123456789');
    expect(m.validateSettingInput(def('marketing.adsId'), 'AW-12').error).toBeTruthy();
  });
  it('beschränkt die Maps-Embed-URL auf Google', () => {
    expect(m.validateSettingInput(def('local.mapsEmbedUrl'), 'https://evil.example/maps/embed').error).toBeTruthy();
    expect(m.validateSettingInput(def('local.mapsEmbedUrl'), 'https://www.google.com/maps/embed?pb=1').value).toBeTruthy();
  });
});

describe('E-Mail-Vorlagen: Platzhalter', () => {
  it('findet Platzhalter', () => {
    expect(m.extractPlaceholders('Hallo {{ name }}, {{firma}} {{NAME}}').sort()).toEqual(['firma', 'name']);
  });
  it('akzeptiert erlaubte Platzhalter', () => {
    const r = m.validateTemplateText('inquiry_received', 'Betreff {{anfragenummer}}', 'Hallo {{name}}\n\n{{zusammenfassung}}');
    expect(r.errors).toEqual({});
  });
  it('lehnt unbekannte Platzhalter ab', () => {
    const r = m.validateTemplateText('inquiry_received', 'Betreff', 'Hallo {{geheim}}');
    expect(r.errors.body).toMatch(/\{\{geheim\}\}/);
  });
  it('erzwingt {{link}} im Passwort-Reset', () => {
    expect(m.validateTemplateText('password_reset', 'Betreff', 'Kein Link').errors.body).toMatch(/Pflicht/);
    expect(m.validateTemplateText('password_reset', 'Betreff', 'Hier: [[button:Neu|{{link}}]]').errors).toEqual({});
  });
  it('erlaubt Buttons nur mit Platzhalter-Link oder https', () => {
    expect(m.validateTemplateText('inquiry_admin', 'B', 'x [[button:A|http://evil.example]]').errors.body).toMatch(/Buttons/);
    expect(m.validateTemplateText('inquiry_admin', 'B', '[[button:A|https://ok.example]]').errors).toEqual({});
  });
  it('verlangt Betreff und Text', () => {
    expect(m.validateTemplateText('appointment', '', 'x').errors.subject).toBeTruthy();
    expect(m.validateTemplateText('appointment', 'x', ' ').errors.body).toBeTruthy();
  });
  it('erkennt den Standardtext einer Vorlage', async () => {
    const { EMAIL_TEMPLATE_BY_KEY } = await import('@/lib/email/templates');
    const d = EMAIL_TEMPLATE_BY_KEY.get('appointment')!;
    expect(m.isDefaultTemplate('appointment', d.subject, d.body, true)).toBe(true);
    expect(m.isDefaultTemplate('appointment', d.subject, d.body, false)).toBe(false);
    expect(m.isDefaultTemplate('appointment', 'x', 'y', true)).toBe(false);
  });
});
