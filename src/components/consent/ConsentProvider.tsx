'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import {
  CONSENT_COOKIE,
  CONSENT_DAYS,
  activeCategories,
  categorySignature,
  consentStillValid,
  hasOptionalServices,
  newConsent,
  parseConsent,
  serializeConsent,
  type Consent,
  type ConsentConfig,
  type TrackEventName,
} from '@/lib/consent';
import { CookieIcon, IconBars, IconCheckSmall, IconMapPin, IconShieldCheck, IconTarget } from './icons';
import { applyConsent, syncAttribution, trackEvent } from './tracking';

type Ctx = { active: boolean; openSettings: () => void };
const ConsentContext = createContext<Ctx>({ active: false, openSettings: () => undefined });

export const useConsent = () => useContext(ConsentContext);

function readCookie(): Consent | null {
  const m = document.cookie.split('; ').find((c) => c.startsWith(`${CONSENT_COOKIE}=`));
  return parseConsent(m ? m.slice(CONSENT_COOKIE.length + 1) : null);
}

function writeCookie(c: Consent) {
  const secure = location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${CONSENT_COOKIE}=${serializeConsent(c)}; Path=/; Max-Age=${CONSENT_DAYS * 86400}; SameSite=Lax${secure}`;
}

/** Sanftes Einblenden: wird erst nach dem ersten Frame „sichtbar“; bei reduzierter Bewegung greift motion-reduce. */
function useEnter() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setOn(true));
    return () => cancelAnimationFrame(id);
  }, []);
  return on;
}

function listDe(items: string[]) {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} und ${items[items.length - 1]}`;
}

export function ConsentProvider({ config: configProp, children }: { config: ConsentConfig; children: ReactNode }) {
  // Stabile Identität, auch wenn der Server-Render ein neues (gleiches) Objekt liefert
  const key = JSON.stringify(configProp);
  const config = useMemo(() => JSON.parse(key) as ConsentConfig, [key]);

  const [consent, setConsent] = useState<Consent | null>(null);
  const [ready, setReady] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const consentRef = useRef<Consent | null>(null);
  const savedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Gespeicherte Entscheidung lesen und anwenden. Der Cookie ist externer Zustand, den der Server nicht kennt;
  // er wird daher bewusst erst nach der Hydration gelesen.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const c = consentStillValid(config, readCookie());
    consentRef.current = c;
    setConsent(c);
    setReady(true);
    applyConsent(config, c);
    syncAttribution(c);
  }, [config]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Ereignisse (Telefonklick, Formular) nur mit Einwilligung an Google weiterreichen
  useEffect(() => {
    const onTrack = (e: Event) => {
      const name = (e as CustomEvent<{ name?: TrackEventName }>).detail?.name;
      if (name === 'phone_click' || name === 'form_submit') trackEvent(name, config, consentRef.current);
    };
    window.addEventListener('ok:track', onTrack);
    return () => window.removeEventListener('ok:track', onTrack);
  }, [config]);

  useEffect(() => () => clearTimeout(savedTimer.current), []);

  const save = useCallback(
    (stats: boolean, marketing: boolean, media: boolean) => {
      const c = newConsent(stats, marketing, media, Date.now(), categorySignature(config));
      writeCookie(c);
      consentRef.current = c;
      setConsent(c);
      setSettingsOpen(false);
      applyConsent(config, c);
      syncAttribution(c);
      setSaved(true);
      clearTimeout(savedTimer.current);
      savedTimer.current = setTimeout(() => setSaved(false), 4500);
    },
    [config],
  );

  const openSettings = useCallback(() => setSettingsOpen(true), []);
  const value = useMemo<Ctx>(() => ({ active: true, openSettings }), [openSettings]);
  const cats = activeCategories(config);

  return (
    <ConsentContext.Provider value={value}>
      {ready && consent === null && !settingsOpen && (
        <ConsentBanner
          config={config}
          onAcceptAll={() => save(cats.stats, cats.marketing, cats.media)}
          onRejectAll={() => save(false, false, false)}
          onSettings={openSettings}
        />
      )}
      {children}
      <ConsentDialog open={settingsOpen} consent={consent} config={config} onClose={() => setSettingsOpen(false)} onSave={save} />
      {ready && consent !== null && !settingsOpen && <FloatingCookieButton onClick={openSettings} />}
      <div role="status" aria-live="polite" className="pointer-events-none fixed bottom-[4.75rem] left-[4.5rem] z-40 md:bottom-16 md:left-[5.25rem]">
        {saved && (
          <p className="on-dark flex items-center gap-2 rounded-sm border border-gold-500/60 max-md:sr-only bg-ink-950 px-3.5 py-2.5 text-sm font-semibold text-ivory-50 shadow-pop">
            <IconCheckSmall width={16} height={16} className="shrink-0 text-gold-400" />
            Ihre Auswahl wurde gespeichert.
          </p>
        )}
      </div>
    </ConsentContext.Provider>
  );
}

/** Kleiner, runder Button zum erneuten Öffnen der Einstellungen. Weicht der mobilen CTA-Leiste und dem Dev-Badge aus. */
function FloatingCookieButton({ onClick }: { onClick: () => void }) {
  const on = useEnter();
  const [typing, setTyping] = useState(false);
  // Mobil erst nach dem ersten Bildschirm einblenden, damit Hero und Illustration frei bleiben
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 420);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => {
    const onIn = (e: FocusEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) setTyping(true);
    };
    const onOut = () => setTyping(false);
    document.addEventListener('focusin', onIn);
    document.addEventListener('focusout', onOut);
    return () => {
      document.removeEventListener('focusin', onIn);
      document.removeEventListener('focusout', onOut);
    };
  }, []);
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Cookie-Einstellungen"
      title="Cookie-Einstellungen"
      className={`on-dark fixed bottom-[4.75rem] left-4 z-40 grid h-10 w-10 place-items-center rounded-full border border-gold-500/70 bg-ink-950 shadow-pop transition duration-500 ease-out hover:scale-105 hover:border-gold-300 motion-reduce:transition-none max-md:bottom-[4.5rem] max-md:left-3 max-md:opacity-80 md:h-11 md:w-11 md:bottom-16 md:left-5 ${typing || !scrolled ? 'max-md:hidden' : ''} ${on ? 'scale-100 opacity-100' : 'scale-75 opacity-0'}`}
    >
      <CookieIcon size={26} />
    </button>
  );
}

function ConsentBanner({
  config,
  onAcceptAll,
  onRejectAll,
  onSettings,
}: {
  config: ConsentConfig;
  onAcceptAll: () => void;
  onRejectAll: () => void;
  onSettings: () => void;
}) {
  const on = useEnter();
  const cats = activeCategories(config);
  const optional = hasOptionalServices(config);
  const names = [cats.stats && 'Statistik', cats.marketing && 'Marketing', cats.media && 'externe Medien (Google Maps)'].filter(Boolean) as string[];

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="consent-title"
      aria-describedby="consent-text"
      className={`on-dark fixed inset-x-0 bottom-0 z-[60] max-h-[88vh] overflow-y-auto overscroll-contain rounded-t-xl border-t-4 border-gold-500 bg-ink-950 text-ivory-100 shadow-pop transition duration-500 ease-out motion-reduce:transition-none md:inset-x-auto md:bottom-6 md:left-1/2 md:w-[min(56rem,calc(100vw-3rem))] md:-translate-x-1/2 md:rounded-md md:border md:border-t-4 md:border-white/15 md:border-t-gold-500 ${on ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'}`}
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div aria-hidden="true" className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-white/25 md:hidden" />
      <div className="flex flex-col gap-3.5 p-4 md:flex-row md:items-center md:gap-8 md:p-7">
        <div className="flex min-w-0 flex-1 gap-4">
          <CookieIcon size={40} className="mt-0.5 shrink-0 md:h-[52px] md:w-[52px]" />
          <div className="min-w-0">
            <h2 id="consent-title" className="font-display text-lg font-bold md:text-xl">
              Ihre Privatsphäre
            </h2>
            <p id="consent-text" className="mt-1 text-[0.86rem] leading-snug text-ink-200 md:mt-1.5 md:text-[0.93rem] md:leading-relaxed">
              {optional ? (
                <>
                  Wir möchten {listDe(names)} nutzen, um unsere Website zu verbessern. Das geschieht nur mit Ihrer Einwilligung – bis dahin werden keine Daten an Google übertragen. Notwendige Speicherung ist immer aktiv.
                </>
              ) : (
                <>Aktuell setzen wir keine Tracking-Dienste ein. Wir speichern nur Ihre Auswahl in einem technisch notwendigen Cookie, damit dieser Hinweis nicht erneut erscheint.</>
              )}{' '}
              <Link href="/datenschutz" className="font-semibold underline decoration-gold-500 decoration-2 underline-offset-4 hover:text-gold-300">
                Datenschutzerklärung
              </Link>
            </p>
          </div>
        </div>
        <div className={`grid shrink-0 grid-cols-2 gap-2 md:w-[21rem] md:grid-cols-1 md:gap-2.5 ${optional ? 'max-md:[&>*:last-child]:col-span-2' : ''}`}>
          {optional ? (
            <>
              <button type="button" onClick={onRejectAll} className="btn btn-outline max-md:min-h-11 max-md:px-3 max-md:py-2 max-md:text-[0.9rem]">
                Nur notwendige
              </button>
              <button type="button" onClick={onAcceptAll} className="btn btn-outline max-md:min-h-11 max-md:px-3 max-md:py-2 max-md:text-[0.9rem]">
                Alle akzeptieren
              </button>
              <button type="button" onClick={onSettings} className="btn btn-outline max-md:min-h-11 max-md:px-3 max-md:py-2 max-md:text-[0.9rem]">
                Einstellungen
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={onRejectAll} className="btn btn-outline max-md:min-h-11 max-md:px-3 max-md:py-2 max-md:text-[0.9rem]">
                Verstanden
              </button>
              <button type="button" onClick={onSettings} className="btn btn-outline max-md:min-h-11 max-md:px-3 max-md:py-2 max-md:text-[0.9rem]">
                Einstellungen
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

type RowState = 'locked' | 'inactive' | 'toggle';

function CategoryRow({
  icon,
  title,
  description,
  state,
  checked,
  onChange,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  state: RowState;
  checked: boolean;
  onChange?: (v: boolean) => void;
}) {
  // Nur „immer aktiv“ ist gesperrt. Kategorien ohne aktuell eingesetzten Dienst lassen sich ebenfalls einstellen (gilt nur, wenn ein Dienst später eingeführt wird – dann wird ohnehin neu gefragt).
  const disabled = state === 'locked';
  const isOn = state === 'locked' ? true : checked;
  const stateText = state === 'locked' ? 'Immer aktiv' : isOn ? 'An' : 'Aus';
  return (
    <li>
      <label
        className={`flex items-start gap-3.5 border p-4 ${disabled ? 'cursor-default border-ink-200 bg-ivory-100' : 'cursor-pointer border-ink-300 hover:border-ink-600'} has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold-500`}
      >
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${state === 'inactive' ? 'bg-ink-100 text-ink-400' : 'bg-gold-100 text-gold-800'}`}>{icon}</span>
        <span className="min-w-0 flex-1">
          <span className="block font-bold leading-snug">{title}</span>
          <span className="mt-0.5 block text-sm leading-relaxed text-ink-700">{description}</span>
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1.5 pt-0.5 text-right">
          <input
            type="checkbox"
            role="switch"
            className="peer sr-only"
            checked={isOn}
            disabled={disabled}
            aria-checked={isOn}
            onChange={(e) => onChange?.(e.target.checked)}
          />
          <span
            aria-hidden="true"
            className={`relative h-7 w-12 rounded-full border-2 transition-colors duration-200 motion-reduce:transition-none ${isOn ? 'border-ink-950 bg-ink-950' : 'border-ink-600 bg-white'} ${disabled ? 'opacity-55' : ''}`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full transition-all duration-200 motion-reduce:transition-none ${isOn ? 'left-[1.4rem] bg-gold-400' : 'left-0.5 bg-ink-600'}`}
            />
          </span>
          <span className={`text-xs font-bold ${state === 'inactive' ? 'text-ink-600' : ''}`}>{stateText}</span>
        </span>
      </label>
    </li>
  );
}

function ConsentDialog({
  open,
  consent,
  config,
  onClose,
  onSave,
}: {
  open: boolean;
  consent: Consent | null;
  config: ConsentConfig;
  onClose: () => void;
  onSave: (stats: boolean, marketing: boolean, media: boolean) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [shown, setShown] = useState(false);
  const [stats, setStats] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [media, setMedia] = useState(false);
  const cats = activeCategories(config);
  const optional = hasOptionalServices(config);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      setStats(!!consent?.stats);
      setMarketing(!!consent?.marketing);
      setMedia(!!consent?.media);
      d.showModal();
      requestAnimationFrame(() => setShown(true));
    }
    if (!open && d.open) d.close();
  }, [open, consent]);

  const trackingNames = [config.gtmId && 'Google Tag Manager', config.ga4Id && 'Google Analytics 4'].filter(Boolean).join(', ');
  const adsNames = [config.adsId && 'Google Ads', config.gtmId && !config.adsId && 'Tags im Google Tag Manager'].filter(Boolean).join(', ');

  return (
    <dialog
      ref={ref}
      onClose={() => {
        setShown(false);
        onClose();
      }}
      aria-labelledby="consent-dlg-title"
      aria-describedby="consent-dlg-intro"
      className="m-auto max-h-[94vh] w-[min(38rem,100vw)] overflow-y-auto overscroll-contain border border-ink-300 bg-white p-0 text-ink-950 shadow-pop backdrop:bg-black/60 max-md:mb-0 max-md:max-w-none max-md:rounded-t-xl md:w-[min(38rem,94vw)]"
    >
      <div className={`p-5 transition duration-300 ease-out motion-reduce:transition-none sm:p-8 ${shown ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'}`}>
        <div className="flex items-center gap-4">
          <CookieIcon size={52} className="shrink-0" />
          <h2 id="consent-dlg-title" className="font-display text-2xl font-bold leading-tight">
            Cookie-Einstellungen
          </h2>
        </div>
        <p id="consent-dlg-intro" className="mt-4 text-[0.95rem] leading-relaxed text-ink-700">
          {optional
            ? `Wählen Sie, welche optionalen Dienste wir nutzen dürfen. Ihre Auswahl gilt ${CONSENT_DAYS} Tage und lässt sich jederzeit über das Cookie-Symbol oder „Cookie-Einstellungen“ im Fuß der Seite ändern.`
            : 'Aktuell setzen wir keine Tracking-Dienste ein. Gespeichert wird nur Ihre Entscheidung in einem technisch notwendigen Cookie (ok_consent).'}
        </p>
        <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-ink-800">
          <IconShieldCheck width={18} height={18} className="shrink-0 text-gold-700" />
          Notwendige Speicherung ist immer aktiv und kann nicht abgewählt werden.
        </p>

        <ul className="mt-5 space-y-3">
          <CategoryRow
            icon={<IconShieldCheck />}
            title="Notwendig"
            description="Speichert nur Ihre Cookie-Auswahl, damit wir sie beim nächsten Besuch berücksichtigen können."
            state="locked"
            checked
          />
          <CategoryRow
            icon={<IconBars />}
            title="Statistik"
            description={cats.stats ? `Misst die Nutzung der Website (${trackingNames}). Dabei werden Kennungen gesetzt und Daten an Google übertragen.` : 'Wir setzen derzeit keine Statistik-Dienste ein.'}
            state={cats.stats ? 'toggle' : 'inactive'}
            checked={stats}
            onChange={setStats}
          />
          <CategoryRow
            icon={<IconTarget />}
            title="Marketing"
            description={cats.marketing ? `Misst, ob nach einem Klick auf eine Anzeige eine Anfrage oder ein Anruf erfolgt (${adsNames}).` : 'Wir setzen derzeit keine Marketing- oder Werbe-Dienste ein.'}
            state={cats.marketing ? 'toggle' : 'inactive'}
            checked={marketing}
            onChange={setMarketing}
          />
          <CategoryRow
            icon={<IconMapPin />}
            title="Externe Medien"
            description={cats.media ? 'Erlaubt das Einbinden von Karten (Google Maps). Dabei wird Ihre IP-Adresse an Google übertragen.' : 'Wir binden derzeit keine externen Medien wie Karten ein.'}
            state={cats.media ? 'toggle' : 'inactive'}
            checked={media}
            onChange={setMedia}
          />
        </ul>

        <p className="mt-5 text-sm">
          <Link href="/datenschutz" className="font-semibold underline decoration-gold-500 decoration-2 underline-offset-4">
            Mehr in der Datenschutzerklärung
          </Link>
        </p>

        <div className={`mt-6 grid gap-2.5 ${optional ? 'sm:grid-cols-3' : ''}`}>
          {optional ? (
            <>
              <button type="button" className="btn btn-outline" onClick={() => onSave(false, false, false)}>
                Nur notwendige
              </button>
              <button type="button" className="btn btn-outline" onClick={() => onSave(cats.stats, cats.marketing, cats.media)}>
                Alle akzeptieren
              </button>
              <button type="button" className="btn btn-outline" onClick={() => onSave(cats.stats && stats, cats.marketing && marketing, cats.media && media)}>
                Auswahl speichern
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-outline" onClick={() => onSave(false, false, false)}>
              Verstanden
            </button>
          )}
        </div>
        <button type="button" className="mt-4 text-sm font-semibold underline underline-offset-4" onClick={onClose}>
          Schließen
        </button>
      </div>
    </dialog>
  );
}
