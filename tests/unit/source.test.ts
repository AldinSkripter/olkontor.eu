import { describe, expect, it } from 'vitest';
import { classifySource, referrerHost } from '@/lib/services/source';

describe('classifySource', () => {
  it('erkennt Google Ads über gclid', () => {
    expect(classifySource({ utm: { gclid: true } }).category).toBe('GOOGLE_ADS');
  });
  it('erkennt Google Ads über utm_medium=cpc', () => {
    expect(classifySource({ utm: { source: 'google', medium: 'cpc', campaign: 'altoel' } }).category).toBe('GOOGLE_ADS');
  });
  it('erkennt organische Suche über Referrer', () => {
    const r = classifySource({ referrer: 'https://www.google.com/', ownHost: 'oel-kontor.de' });
    expect(r.category).toBe('ORGANIC');
    expect(r.referrerHost).toBe('google.com');
  });
  it('erkennt Social Media', () => {
    expect(classifySource({ referrer: 'https://l.facebook.com/x' }).category).toBe('SOCIAL');
    expect(classifySource({ utm: { source: 'instagram' } }).category).toBe('SOCIAL');
  });
  it('erkennt Referral', () => {
    expect(classifySource({ referrer: 'https://branchenbuch.example/firma' }).category).toBe('REFERRAL');
  });
  it('ignoriert interne Referrer (Direkt)', () => {
    expect(classifySource({ referrer: 'https://www.oel-kontor.de/leistungen', ownHost: 'oel-kontor.de' }).category).toBe('DIRECT');
  });
  it('ohne Angaben: Direkt', () => {
    expect(classifySource({}).category).toBe('DIRECT');
  });
  it('referrerHost ist robust gegen Müll', () => {
    expect(referrerHost('kein url')).toBeUndefined();
    expect(referrerHost('https://WWW.Beispiel.DE/x')).toBe('beispiel.de');
  });
});
