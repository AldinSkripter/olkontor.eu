/**
 * Reine Consent-Logik (ohne Browser-/Server-Abhängigkeiten, daher testbar).
 *
 * Kategorien:
 *  - stats:     Google Tag Manager / Google Analytics 4 (Statistik)
 *  - marketing: Google Ads (Conversion-Messung)
 *  - media:     externe Medien (Google Maps)
 */

export const CONSENT_COOKIE = 'ok_consent';
export const CONSENT_DAYS = 180;
export const CONSENT_VERSION = 1;

/** `a` = Signatur der zum Zeitpunkt der Entscheidung aktiven Kategorien (z. B. "000"). Ändert sich die Konfiguration, wird neu gefragt. */
export type Consent = { v: 1; stats: boolean; marketing: boolean; media: boolean; ts: number; a?: string };

export type TrackingConfig = {
  gtmId: string;
  ga4Id: string;
  adsId: string;
  adsFormLabel: string;
  adsPhoneLabel: string;
};

export type ConsentConfig = TrackingConfig & {
  /** Marketing/Tracking im Admin aktiviert (marketing.enabled) */
  enabled: boolean;
  /** Cookie-Hinweis immer anzeigen (privacy.consentAlways) */
  always: boolean;
  /** Google Maps eingebunden (local.mapsEnabled) */
  maps: boolean;
};

/** Tracking-Dienste sind nur aktiv, wenn Marketing eingeschaltet ist UND mindestens eine gültige ID vorliegt. */
export function trackingActive(cfg: ConsentConfig): boolean {
  return cfg.enabled && !!(cfg.gtmId || cfg.ga4Id || cfg.adsId);
}

/** Der Cookie-Hinweis wird angezeigt: immer (Standard), bei aktivem Tracking oder bei eingebundener Karte. */
export function consentSystemActive(cfg: ConsentConfig): boolean {
  return cfg.always || cfg.maps || trackingActive(cfg);
}

export function newConsent(stats: boolean, marketing: boolean, media = false, now = Date.now(), a?: string): Consent {
  return a === undefined ? { v: CONSENT_VERSION, stats, marketing, media, ts: now } : { v: CONSENT_VERSION, stats, marketing, media, ts: now, a };
}

/** Signatur der aktuell aktiven optionalen Kategorien: je Stelle 1 = aktiv (Statistik, Marketing, Medien). */
export function categorySignature(cfg: ConsentConfig): string {
  const k = activeCategories(cfg);
  return `${+k.stats}${+k.marketing}${+k.media}`;
}

/** Eine gespeicherte Entscheidung gilt nur für die Kategorien, die beim Speichern aktiv waren. Kommt ein Dienst hinzu, wird neu gefragt. */
export function consentStillValid(cfg: ConsentConfig, consent: Consent | null): Consent | null {
  if (!consent) return null;
  return (consent.a ?? '000') === categorySignature(cfg) ? consent : null;
}

export function serializeConsent(c: Consent): string {
  return encodeURIComponent(JSON.stringify(c.a === undefined ? { v: c.v, stats: c.stats, marketing: c.marketing, media: c.media, ts: c.ts } : { v: c.v, stats: c.stats, marketing: c.marketing, media: c.media, ts: c.ts, a: c.a }));
}

/** Liest den Cookie-Wert. Ungültige, manipulierte oder abgelaufene Werte ergeben `null` (= keine Entscheidung). */
export function parseConsent(raw: string | null | undefined, now = Date.now()): Consent | null {
  if (!raw) return null;
  try {
    const data: unknown = JSON.parse(decodeURIComponent(raw));
    if (!data || typeof data !== 'object') return null;
    const d = data as Record<string, unknown>;
    if (d.v !== CONSENT_VERSION) return null;
    if (typeof d.stats !== 'boolean' || typeof d.marketing !== 'boolean') return null;
    if (d.media !== undefined && typeof d.media !== 'boolean') return null;
    if (typeof d.ts !== 'number' || !Number.isFinite(d.ts)) return null;
    if (d.ts > now + 60_000) return null;
    if (now - d.ts > CONSENT_DAYS * 86_400_000) return null;
    const base = { v: 1 as const, stats: d.stats, marketing: d.marketing, media: d.media === true, ts: d.ts };
    return typeof d.a === 'string' && /^[01]{3}$/.test(d.a) ? { ...base, a: d.a } : base;
  } catch {
    return null;
  }
}

/** Das Banner erscheint nur, wenn das System aktiv ist und noch keine gültige Entscheidung vorliegt. */
export function needsBanner(cfg: ConsentConfig, consent: Consent | null): boolean {
  return consentSystemActive(cfg) && consent === null;
}

/** Welche optionalen Kategorien sind mit der aktuellen Konfiguration überhaupt aktiv (für den Einstellungsdialog)? */
export function activeCategories(cfg: ConsentConfig): { stats: boolean; marketing: boolean; media: boolean } {
  const t = trackingActive(cfg);
  return { stats: t && !!(cfg.gtmId || cfg.ga4Id), marketing: t && !!(cfg.adsId || cfg.gtmId), media: cfg.maps };
}

/** Gibt es überhaupt einen optionalen Dienst, über den entschieden werden kann? */
export function hasOptionalServices(cfg: ConsentConfig): boolean {
  const c = activeCategories(cfg);
  return c.stats || c.marketing || c.media;
}

export type ScriptPlan = {
  /** GTM-Container laden (deckt GA4/Ads-Tags im Container ab) */
  gtm: string | null;
  /** gtag.js laden (ohne GTM): erste ID als Loader, alle IDs werden konfiguriert */
  gtag: { loaderId: string; configIds: string[] } | null;
  signals: {
    analytics_storage: 'granted' | 'denied';
    ad_storage: 'granted' | 'denied';
    ad_user_data: 'granted' | 'denied';
    ad_personalization: 'granted' | 'denied';
  };
};

/** Entscheidet, was bei gegebener Einwilligung geladen werden darf. Ohne Einwilligung: nichts. */
export function planScripts(cfg: ConsentConfig, consent: Consent | null): ScriptPlan {
  // Ohne aktiviertes Marketing wird nie etwas geladen – auch wenn noch IDs gespeichert sind.
  const stats = !!consent?.stats && cfg.enabled;
  const marketing = !!consent?.marketing && cfg.enabled;
  const signals: ScriptPlan['signals'] = {
    analytics_storage: stats ? 'granted' : 'denied',
    ad_storage: marketing ? 'granted' : 'denied',
    ad_user_data: marketing ? 'granted' : 'denied',
    ad_personalization: marketing ? 'granted' : 'denied',
  };
  if (!stats && !marketing) return { gtm: null, gtag: null, signals };
  if (cfg.gtmId) return { gtm: cfg.gtmId, gtag: null, signals };
  const ids: string[] = [];
  if (stats && cfg.ga4Id) ids.push(cfg.ga4Id);
  if (marketing && cfg.adsId) ids.push(cfg.adsId);
  if (!ids.length) return { gtm: null, gtag: null, signals };
  return { gtm: null, gtag: { loaderId: ids[0], configIds: ids }, signals };
}

export type TrackEventName = 'phone_click' | 'form_submit';

/** Liefert gtag-Aufrufe (als Argumentlisten) für ein Ereignis – nur soweit eingewilligt und konfiguriert. */
export function eventCalls(name: TrackEventName, cfg: ConsentConfig, consent: Consent | null): unknown[][] {
  if (!consent || !cfg.enabled) return [];
  const calls: unknown[][] = [];
  if (consent.stats && (cfg.ga4Id || cfg.gtmId)) {
    calls.push(['event', name === 'form_submit' ? 'generate_lead' : 'phone_click', { event_category: 'kontakt' }]);
  }
  if (consent.marketing && cfg.adsId) {
    const label = name === 'form_submit' ? cfg.adsFormLabel : cfg.adsPhoneLabel;
    if (label) calls.push(['event', 'conversion', { send_to: `${cfg.adsId}/${label}` }]);
  }
  return calls;
}

const GOOGLE_COOKIE = /^(_ga(_.+)?|_gid|_gat(_.+)?|_gcl_.+|_gac_.+|_dc_gtm_.+|FPLC|FPID)$/;

export function isGoogleCookie(name: string): boolean {
  return GOOGLE_COOKIE.test(name.trim());
}

export function googleCookieNames(cookieHeader: string): string[] {
  return cookieHeader
    .split(';')
    .map((c) => c.split('=')[0].trim())
    .filter((n) => n && isGoogleCookie(n));
}

const ATTR_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'] as const;

/**
 * Herkunft des ersten Seitenaufrufs (nur mit Statistik-Einwilligung in sessionStorage `ok_attr` abzulegen).
 * Format passt zu QuoteForm.readAttribution: utm_*, referrer, gclid:'1'.
 */
export function buildAttribution(search: string, referrer: string, ownHost: string): Record<string, string> {
  const out: Record<string, string> = {};
  const p = new URLSearchParams(search);
  for (const k of ATTR_KEYS) {
    const v = p.get(k);
    if (v) out[k] = v.slice(0, 150);
  }
  if (p.has('gclid')) out.gclid = '1';
  if (referrer) {
    try {
      const u = new URL(referrer);
      if (u.hostname.replace(/^www\./, '') !== ownHost.replace(/^www\./, '')) out.referrer = referrer.slice(0, 300);
    } catch {
      /* ungültiger Referrer wird ignoriert */
    }
  }
  return out;
}
