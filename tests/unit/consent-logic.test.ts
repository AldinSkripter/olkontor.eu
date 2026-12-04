import { describe, expect, it } from 'vitest';
import {
  CONSENT_DAYS,
  activeCategories,
  buildAttribution,
  consentSystemActive,
  eventCalls,
  googleCookieNames,
  hasOptionalServices,
  isGoogleCookie,
  needsBanner,
  newConsent,
  parseConsent,
  planScripts,
  serializeConsent,
  trackingActive,
  type ConsentConfig,
} from '@/lib/consent';

const cfg: ConsentConfig = {
  enabled: true,
  always: true,
  maps: false,
  gtmId: '',
  ga4Id: 'G-ABC12345',
  adsId: 'AW-123456789',
  adsFormLabel: 'formLbl',
  adsPhoneLabel: 'phoneLbl',
};
/** Nichts konfiguriert: kein Google, keine Karte – Hinweis nur wegen „immer anzeigen“ */
const bare: ConsentConfig = { ...cfg, enabled: false, gtmId: '', ga4Id: '', adsId: '', adsFormLabel: '', adsPhoneLabel: '' };
const NOW = 1_800_000_000_000;
const nc = (stats: boolean, marketing: boolean, media = false) => newConsent(stats, marketing, media, NOW);

describe('Consent-Cookie', () => {
  it('serialisiert und parst eine gültige Entscheidung (inkl. externe Medien)', () => {
    const c = nc(true, false, true);
    expect(parseConsent(serializeConsent(c), NOW + 1000)).toEqual(c);
  });
  it('akzeptiert ältere Cookies ohne „media“ als nicht eingewilligt', () => {
    const raw = encodeURIComponent(JSON.stringify({ v: 1, stats: true, marketing: false, ts: NOW }));
    expect(parseConsent(raw, NOW)).toEqual({ v: 1, stats: true, marketing: false, media: false, ts: NOW });
  });
  it.each([
    ['leer', ''],
    ['kein JSON', 'abc'],
    ['falsche Version', encodeURIComponent(JSON.stringify({ v: 2, stats: true, marketing: true, ts: NOW }))],
    ['falsche Typen', encodeURIComponent(JSON.stringify({ v: 1, stats: 'ja', marketing: true, ts: NOW }))],
    ['falscher Typ bei media', encodeURIComponent(JSON.stringify({ v: 1, stats: true, marketing: true, media: 'x', ts: NOW }))],
    ['kein Zeitstempel', encodeURIComponent(JSON.stringify({ v: 1, stats: true, marketing: true }))],
  ])('verwirft ungültigen Wert: %s', (_n, raw) => {
    expect(parseConsent(raw, NOW)).toBeNull();
  });
  it('verwirft abgelaufene und zukünftige Zeitstempel', () => {
    expect(parseConsent(serializeConsent(newConsent(true, true, false, NOW - (CONSENT_DAYS + 1) * 86_400_000)), NOW)).toBeNull();
    expect(parseConsent(serializeConsent(newConsent(true, true, false, NOW + 10 * 60_000)), NOW)).toBeNull();
  });
  it('behandelt null/undefined als „keine Entscheidung“', () => {
    expect(parseConsent(null)).toBeNull();
    expect(parseConsent(undefined)).toBeNull();
  });
});

describe('Hinweis immer anzeigen (Standard)', () => {
  it('zeigt den Hinweis auch ohne Tracking und Karte', () => {
    expect(consentSystemActive(bare)).toBe(true);
    expect(needsBanner(bare, null)).toBe(true);
    expect(trackingActive(bare)).toBe(false);
  });
  it('bietet dann keine optionalen Dienste an (alle Kategorien „derzeit nicht aktiv“)', () => {
    expect(activeCategories(bare)).toEqual({ stats: false, marketing: false, media: false });
    expect(hasOptionalServices(bare)).toBe(false);
  });
  it('ist abschaltbar: ohne Tracking, Karte und „immer“ kein Hinweis', () => {
    const off = { ...bare, always: false };
    expect(consentSystemActive(off)).toBe(false);
    expect(needsBanner(off, null)).toBe(false);
  });
  it('bleibt bei aktivem Tracking oder aktiver Karte auch ohne „immer“ sichtbar', () => {
    expect(consentSystemActive({ ...cfg, always: false })).toBe(true);
    expect(consentSystemActive({ ...bare, always: false, maps: true })).toBe(true);
  });
  it('Tracking zählt nur mit aktiviertem Marketing und gültiger ID', () => {
    expect(trackingActive({ ...cfg, enabled: false })).toBe(false);
    expect(trackingActive({ ...cfg, ga4Id: '', adsId: '', gtmId: '' })).toBe(false);
    expect(trackingActive(cfg)).toBe(true);
  });
  it('zeigt das Banner nur ohne gültige Entscheidung', () => {
    expect(needsBanner(cfg, null)).toBe(true);
    expect(needsBanner(cfg, nc(false, false))).toBe(false);
  });
  it('liefert aktive Kategorien je nach IDs, Marketing-Schalter und Karte', () => {
    expect(activeCategories({ ...cfg, adsId: '' })).toEqual({ stats: true, marketing: false, media: false });
    expect(activeCategories({ ...cfg, ga4Id: '', gtmId: '' })).toEqual({ stats: false, marketing: true, media: false });
    expect(activeCategories({ ...cfg, enabled: false, maps: true })).toEqual({ stats: false, marketing: false, media: true });
  });
});

describe('Skript-Plan', () => {
  it('lädt ohne Einwilligung nichts und setzt alle Signale auf denied', () => {
    for (const c of [null, nc(false, false)]) {
      const p = planScripts(cfg, c);
      expect(p.gtm).toBeNull();
      expect(p.gtag).toBeNull();
      expect(Object.values(p.signals).every((v) => v === 'denied')).toBe(true);
    }
  });
  it('lädt nie etwas, wenn Marketing im Admin ausgeschaltet ist – auch bei vorhandenen IDs und Einwilligung', () => {
    const p = planScripts({ ...cfg, enabled: false, gtmId: 'GTM-ABCD123' }, nc(true, true));
    expect(p.gtm).toBeNull();
    expect(p.gtag).toBeNull();
    expect(Object.values(p.signals).every((v) => v === 'denied')).toBe(true);
  });
  it('lädt gtag nur für eingewilligte Kategorien', () => {
    const stats = planScripts(cfg, nc(true, false));
    expect(stats.gtag).toEqual({ loaderId: 'G-ABC12345', configIds: ['G-ABC12345'] });
    expect(stats.signals.analytics_storage).toBe('granted');
    expect(stats.signals.ad_storage).toBe('denied');
    const mk = planScripts(cfg, nc(false, true));
    expect(mk.gtag).toEqual({ loaderId: 'AW-123456789', configIds: ['AW-123456789'] });
    expect(mk.signals.ad_user_data).toBe('granted');
    expect(planScripts(cfg, nc(true, true)).gtag?.configIds).toEqual(['G-ABC12345', 'AW-123456789']);
  });
  it('bevorzugt den Tag Manager, sobald irgendeine Einwilligung vorliegt', () => {
    const withGtm = { ...cfg, gtmId: 'GTM-ABCD123' };
    expect(planScripts(withGtm, nc(true, false)).gtm).toBe('GTM-ABCD123');
    expect(planScripts(withGtm, nc(true, false)).gtag).toBeNull();
    expect(planScripts(withGtm, nc(false, false)).gtm).toBeNull();
  });
  it('externe Medien lösen kein Google-Skript aus', () => {
    const p = planScripts(cfg, nc(false, false, true));
    expect(p.gtm).toBeNull();
    expect(p.gtag).toBeNull();
  });
});

describe('Ereignisse', () => {
  it('sendet ohne Einwilligung nichts', () => {
    expect(eventCalls('form_submit', cfg, null)).toEqual([]);
    expect(eventCalls('form_submit', cfg, nc(false, false))).toEqual([]);
  });
  it('sendet nichts, wenn Marketing im Admin aus ist', () => {
    expect(eventCalls('form_submit', { ...cfg, enabled: false }, nc(true, true))).toEqual([]);
  });
  it('trennt Statistik- und Ads-Ereignisse nach Einwilligung', () => {
    expect(eventCalls('form_submit', cfg, nc(true, false))).toEqual([['event', 'generate_lead', { event_category: 'kontakt' }]]);
    expect(eventCalls('phone_click', cfg, nc(false, true))).toEqual([['event', 'conversion', { send_to: 'AW-123456789/phoneLbl' }]]);
    expect(eventCalls('form_submit', cfg, nc(true, true))).toHaveLength(2);
  });
  it('überspringt Conversion ohne Label', () => {
    expect(eventCalls('form_submit', { ...cfg, adsFormLabel: '' }, nc(false, true))).toEqual([]);
  });
});

describe('Google-Cookies und Attribution', () => {
  it('erkennt nur Google-Cookies', () => {
    for (const n of ['_ga', '_ga_ABC123', '_gid', '_gcl_au', '_gac_UA-1', 'FPLC']) expect(isGoogleCookie(n)).toBe(true);
    for (const n of ['ok_consent', 'session', '_gatekeeper_x']) expect(isGoogleCookie(n)).toBe(false);
    expect(googleCookieNames('ok_consent=1; _ga=GA1; _gid=x; foo=bar')).toEqual(['_ga', '_gid']);
  });
  it('baut die Attribution im Format der Formularlogik', () => {
    const a = buildAttribution('?utm_source=google&utm_medium=cpc&utm_campaign=x&gclid=abc', 'https://www.google.de/', 'oel-kontor.de');
    expect(a).toEqual({ utm_source: 'google', utm_medium: 'cpc', utm_campaign: 'x', gclid: '1', referrer: 'https://www.google.de/' });
  });
  it('ignoriert interne und ungültige Referrer', () => {
    expect(buildAttribution('', 'https://www.oel-kontor.de/seite', 'oel-kontor.de')).toEqual({});
    expect(buildAttribution('', 'kein-url', 'oel-kontor.de')).toEqual({});
  });
});
