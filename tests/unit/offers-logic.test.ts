import { describe, expect, it } from 'vitest';
import { defaultValidUntil, effectiveOfferStatus, offerFileName, taxNotes } from '@/lib/services/offers-logic';
import { dayKeyOf } from '@/lib/services/pickups-logic';

describe('Gültigkeit von Angeboten', () => {
  it('schlägt +30 Tage vor (Berliner Kalendertag)', () => {
    const v = defaultValidUntil(new Date('2026-12-04T10:00:00Z'));
    expect(dayKeyOf(v)).toBe('2027-01-03');
    expect(dayKeyOf(defaultValidUntil(new Date('2026-12-31T23:30:00Z')))).toBe('2027-01-31'); // 1.1. in Berlin + 30
  });

  it('zeigt versendete Angebote erst NACH dem Gültigkeitstag als abgelaufen an', () => {
    const until = new Date('2026-12-10T11:00:00Z'); // 10.12. 12:00 Berlin
    expect(effectiveOfferStatus('VERSENDET', until, new Date('2026-12-10T22:00:00Z'))).toBe('VERSENDET'); // 10.12. 23:00 Berlin
    expect(effectiveOfferStatus('VERSENDET', until, new Date('2026-12-10T23:30:00Z'))).toBe('ABGELAUFEN'); // 11.12. 00:30 Berlin
  });

  it('verändert andere Status nicht', () => {
    const past = new Date('2020-01-01T00:00:00Z');
    expect(effectiveOfferStatus('ENTWURF', past)).toBe('ENTWURF');
    expect(effectiveOfferStatus('ANGENOMMEN', past)).toBe('ANGENOMMEN');
    expect(effectiveOfferStatus('VERSENDET', null)).toBe('VERSENDET');
  });
});

describe('Steuerhinweise', () => {
  it('gibt nur aus, was in den Einstellungen steht', () => {
    expect(taxNotes({ smallBusiness: false, vatId: '', taxNumber: '' })).toEqual([]);
    expect(taxNotes({ smallBusiness: true, vatId: '', taxNumber: '' })).toEqual(['Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.']);
    expect(taxNotes({ smallBusiness: false, vatId: 'DE1', taxNumber: '12/345' })).toEqual(['USt-IdNr.: DE1', 'Steuernummer: 12/345']);
  });
});

describe('Dateiname', () => {
  it('bereinigt Sonderzeichen', () => {
    expect(offerFileName('ANG-2026-0001')).toBe('Angebot-ANG-2026-0001.pdf');
    expect(offerFileName('ANG/../x y')).toBe('Angebot-ANG____x_y.pdf');
  });
});
