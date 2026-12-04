import { useId, type SVGProps } from 'react';

/** Eigens gezeichnetes Keks-Symbol (Gold mit Amber-Schatten, Anthrazit-Chips, Bissstellen) – kein Emoji. */
export function CookieIcon({ size = 44, ...rest }: { size?: number } & SVGProps<SVGSVGElement>) {
  const id = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false" {...rest}>
      <defs>
        <clipPath id={`${id}-body`}>
          <circle cx="24" cy="25" r="19" />
        </clipPath>
        <mask id={`${id}-bite`} maskUnits="userSpaceOnUse" x="0" y="0" width="48" height="48">
          <rect width="48" height="48" fill="#fff" />
          <circle cx="39.5" cy="11.5" r="8" fill="#000" />
          <circle cx="44.5" cy="26" r="4.2" fill="#000" />
        </mask>
      </defs>
      <g mask={`url(#${id}-bite)`}>
        <circle cx="24" cy="25" r="19" fill="#B87A16" />
        <g clipPath={`url(#${id}-body)`}>
          <circle cx="21.5" cy="22.5" r="19" fill="#D4A017" />
        </g>
        <ellipse cx="16.5" cy="19" rx="3" ry="2.6" fill="#191919" />
        <ellipse cx="27" cy="31" rx="3.2" ry="2.8" fill="#191919" />
        <ellipse cx="14" cy="32" rx="2.3" ry="2" fill="#191919" />
        <ellipse cx="28.5" cy="19.5" rx="2.1" ry="1.9" fill="#191919" />
        <ellipse cx="21" cy="39.5" rx="1.8" ry="1.5" fill="#191919" />
      </g>
      <circle cx="9" cy="9" r="1.4" fill="#F2CC60" />
      <circle cx="44" cy="40" r="1.2" fill="#F2CC60" />
    </svg>
  );
}

const base = {
  width: 22,
  height: 22,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  focusable: false,
};
type P = SVGProps<SVGSVGElement>;

/** Schild mit Haken – notwendig */
export const IconShieldCheck = (p: P) => (
  <svg {...base} {...p}>
    <path d="M12 3l7.5 2.7v5.6c0 4.5-3.1 8.2-7.5 9.7-4.4-1.5-7.5-5.2-7.5-9.7V5.7L12 3z" />
    <path d="M8.6 12.1l2.4 2.4 4.5-4.7" />
  </svg>
);

/** Balkendiagramm – Statistik */
export const IconBars = (p: P) => (
  <svg {...base} {...p}>
    <path d="M4 20h16" />
    <rect x="5.5" y="12" width="3.2" height="6.5" rx="0.6" />
    <rect x="10.4" y="7" width="3.2" height="11.5" rx="0.6" />
    <rect x="15.3" y="9.5" width="3.2" height="9" rx="0.6" />
  </svg>
);

/** Zielscheibe – Marketing */
export const IconTarget = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <circle cx="12" cy="12" r="4.8" />
    <circle cx="12" cy="12" r="1.1" fill="currentColor" />
  </svg>
);

/** Karte mit Pin – externe Medien (Google Maps) */
export const IconMapPin = (p: P) => (
  <svg {...base} {...p}>
    <path d="M12 21s6-5.2 6-10a6 6 0 0 0-12 0c0 4.8 6 10 6 10z" />
    <circle cx="12" cy="11" r="2.2" />
  </svg>
);

export const IconCheckSmall = (p: P) => (
  <svg {...base} strokeWidth={2.4} {...p}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);
