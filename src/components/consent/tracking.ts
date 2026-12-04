/* Browser-Laufzeit für Google-Dienste. Lädt NICHTS ohne Einwilligung (siehe planScripts in @/lib/consent). */
import {
  buildAttribution,
  eventCalls,
  googleCookieNames,
  planScripts,
  type Consent,
  type TrackEventName,
  type ConsentConfig,
} from '@/lib/consent';

type GtagFn = (...args: unknown[]) => void;
declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: GtagFn;
    __okTracking?: { defaultSet: boolean; gtm: string | null; gtagLoader: string | null; configured: string[] };
    [key: `ga-disable-${string}`]: boolean | undefined;
  }
}

const state = () => (window.__okTracking ??= { defaultSet: false, gtm: null, gtagLoader: null, configured: [] });

function ensureGtag(): GtagFn {
  window.dataLayer ??= [];
  if (!window.gtag) {
    // Google erwartet das originale `arguments`-Objekt in der dataLayer-Queue
    window.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer!.push(arguments);
    };
  }
  return window.gtag;
}

function loadScript(src: string) {
  const s = document.createElement('script');
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
}

/** Setzt Consent Mode (v2), lädt bei Einwilligung die benötigten Skripte und aktualisiert die Signale bei Widerruf. */
export function applyConsent(cfg: ConsentConfig, consent: Consent | null) {
  const plan = planScripts(cfg, consent);
  const st = state();
  const anyAllowed = !!(plan.gtm || plan.gtag);

  if (!anyAllowed && !st.gtm && !st.gtagLoader) return; // nichts geladen, nichts zu tun

  const gtag = ensureGtag();
  if (!st.defaultSet) {
    gtag('consent', 'default', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      wait_for_update: 500,
    });
    st.defaultSet = true;
  }
  gtag('consent', 'update', plan.signals);

  if (plan.gtm && !st.gtm) {
    st.gtm = plan.gtm;
    window.dataLayer!.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    loadScript(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(plan.gtm)}`);
  }
  if (plan.gtag) {
    if (!st.gtagLoader) {
      st.gtagLoader = plan.gtag.loaderId;
      gtag('js', new Date());
      loadScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(plan.gtag.loaderId)}`);
    }
    for (const id of plan.gtag.configIds) {
      if (!st.configured.includes(id)) {
        st.configured.push(id);
        window[`ga-disable-${id}`] = false;
        gtag('config', id);
      }
    }
  }
  if (!anyAllowed) {
    // Widerruf nach bereits erfolgtem Laden: Messung abschalten, Cookies entfernen (kein erneutes Laden)
    for (const id of [cfg.ga4Id, cfg.adsId].filter(Boolean)) window[`ga-disable-${id}`] = true;
    deleteGoogleCookies();
  } else {
    // Kategorie einzeln widerrufen: Messung der nicht erlaubten Kennung abschalten
    if (cfg.ga4Id) window[`ga-disable-${cfg.ga4Id}`] = !consent?.stats;
  }
}

export function deleteGoogleCookies() {
  const host = location.hostname;
  const parts = host.split('.');
  const domains = new Set<string>([host, `.${host}`]);
  for (let i = 1; i < parts.length - 1; i++) domains.add(`.${parts.slice(i).join('.')}`);
  for (const name of googleCookieNames(document.cookie)) {
    document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax`;
    for (const d of domains) document.cookie = `${name}=; Max-Age=0; Path=/; Domain=${d}; SameSite=Lax`;
  }
}

/** Leitet ein ok:track-Ereignis an Google weiter – nur mit passender Einwilligung. */
export function trackEvent(name: TrackEventName, cfg: ConsentConfig, consent: Consent | null) {
  const calls = eventCalls(name, cfg, consent);
  if (!calls.length) return;
  const gtag = ensureGtag();
  for (const c of calls) gtag(...c);
  if (cfg.gtmId && consent?.stats) window.dataLayer!.push({ event: name });
}

const ATTR_KEY = 'ok_attr';

/** Herkunft der ersten Seite nur mit Statistik-Einwilligung merken (sessionStorage); sonst nichts. */
export function syncAttribution(consent: Consent | null) {
  try {
    if (!consent?.stats) {
      sessionStorage.removeItem(ATTR_KEY);
      return;
    }
    if (sessionStorage.getItem(ATTR_KEY)) return;
    const attr = buildAttribution(location.search, document.referrer, location.hostname);
    if (Object.keys(attr).length) sessionStorage.setItem(ATTR_KEY, JSON.stringify(attr));
  } catch {
    /* sessionStorage nicht verfügbar */
  }
}
