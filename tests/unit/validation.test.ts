import { describe, expect, it } from 'vitest';
import { inquirySchema, contactSchema } from '@/lib/validation/public-forms';
import { flattenZodErrors } from '@/lib/validation/common';

const valid = {
  companyName: 'Restaurant Adler',
  businessType: 'RESTAURANT',
  contactPerson: 'Max Mustermann',
  phone: '+49 160 8140656',
  email: 'Max@Beispiel.de',
  postalCode: '77886',
  city: 'Lauf',
  street: 'Hauptstraße 1',
  oilType: 'Frittieröl',
  monthlyVolume: 'V50_100',
  hasContainer: 'JA',
  pickupPreference: 'REGELMAESSIG',
  privacyAccepted: true,
};

describe('inquirySchema', () => {
  it('akzeptiert gültige Eingaben und normalisiert die E-Mail', () => {
    const r = inquirySchema.safeParse(valid);
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.email).toBe('max@beispiel.de');
  });

  it('verlangt Pflichtfelder mit deutschen Meldungen', () => {
    const r = inquirySchema.safeParse({ ...valid, companyName: '', email: 'kaputt', postalCode: '123' });
    expect(r.success).toBe(false);
    if (!r.success) {
      const e = flattenZodErrors(r.error);
      expect(e.companyName).toMatch(/erforderlich/);
      expect(e.email).toMatch(/gültige E-Mail/);
      expect(e.postalCode).toMatch(/fünfstellige/);
    }
  });

  it('verlangt die Datenschutz-Bestätigung', () => {
    const r = inquirySchema.safeParse({ ...valid, privacyAccepted: false });
    expect(r.success).toBe(false);
    if (!r.success) expect(flattenZodErrors(r.error).privacyAccepted).toMatch(/Datenschutz/);
  });

  it('lehnt unbekannte Enum-Werte ab', () => {
    expect(inquirySchema.safeParse({ ...valid, businessType: 'RAFFINERIE' }).success).toBe(false);
    expect(inquirySchema.safeParse({ ...valid, monthlyVolume: 'VIEL' }).success).toBe(false);
  });

  it('lehnt befüllten Honeypot ab', () => {
    expect(inquirySchema.safeParse({ ...valid, website: 'http://spam' }).success).toBe(false);
  });

  it.each(['+49 160 8140656', '0160/8140656', '(07841) 12345', '07841 123456'])('akzeptiert Telefonnummer %s', (phone) => {
    expect(inquirySchema.safeParse({ ...valid, phone }).success).toBe(true);
  });

  it.each(['abc', '12', '+++', '<script>'])('lehnt Telefonnummer %s ab', (phone) => {
    expect(inquirySchema.safeParse({ ...valid, phone }).success).toBe(false);
  });

  it('begrenzt Textlängen', () => {
    expect(inquirySchema.safeParse({ ...valid, message: 'x'.repeat(2001) }).success).toBe(false);
  });
});

describe('contactSchema', () => {
  it('akzeptiert gültige Nachricht', () => {
    expect(contactSchema.safeParse({ name: 'Anna', email: 'anna@beispiel.de', message: 'Hallo', privacyAccepted: true }).success).toBe(true);
  });
  it('verlangt Nachricht und Datenschutz', () => {
    const r = contactSchema.safeParse({ name: 'Anna', email: 'anna@beispiel.de', message: '', privacyAccepted: false });
    expect(r.success).toBe(false);
  });
});
