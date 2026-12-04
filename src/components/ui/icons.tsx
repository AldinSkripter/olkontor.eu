/** Kleine, konsistente Linien-Piktogramme (24er Raster, 1.75 Stroke). */
import type { SVGProps } from 'react';

const base = {
  width: 24,
  height: 24,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

type P = SVGProps<SVGSVGElement>;

export const IconPhone = (p: P) => (
  <svg {...base} {...p}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" /></svg>
);
export const IconArrow = (p: P) => (
  <svg {...base} {...p}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);
export const IconArrowDown = (p: P) => (
  <svg {...base} {...p}><path d="M12 5v14M6 13l6 6 6-6" /></svg>
);
export const IconCheck = (p: P) => (
  <svg {...base} {...p}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
);
export const IconClose = (p: P) => (
  <svg {...base} {...p}><path d="M6 6l12 12M18 6L6 18" /></svg>
);
export const IconMenu = (p: P) => (
  <svg {...base} {...p}><path d="M4 7h16M4 12h16M4 17h16" /></svg>
);
export const IconMail = (p: P) => (
  <svg {...base} {...p}><rect x="3" y="5" width="18" height="14" rx="1.5" /><path d="M3.5 6.5l8.5 6.5 8.5-6.5" /></svg>
);
export const IconPin = (p: P) => (
  <svg {...base} {...p}><path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
);
export const IconClock = (p: P) => (
  <svg {...base} {...p}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
);
export const IconPlus = (p: P) => (
  <svg {...base} {...p}><path d="M12 5v14M5 12h14" /></svg>
);
export const IconMinus = (p: P) => (
  <svg {...base} {...p}><path d="M5 12h14" /></svg>
);
export const IconInfo = (p: P) => (
  <svg {...base} {...p}><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></svg>
);
export const IconAlert = (p: P) => (
  <svg {...base} {...p}><path d="M12 4l9 16H3L12 4z" /><path d="M12 10v4M12 17h.01" /></svg>
);

/** Leistungs-Piktogramme (größer, eigenständig gezeichnet) */
export const PictoBarrel = (p: P) => (
  <svg {...base} viewBox="0 0 48 48" width={48} height={48} strokeWidth={1.5} {...p}>
    <ellipse cx="24" cy="11" rx="12" ry="4" /><path d="M12 11v26c0 2.2 5.4 4 12 4s12-1.8 12-4V11" />
    <path d="M12 19c0 2.2 5.4 4 12 4s12-1.8 12-4M12 29c0 2.2 5.4 4 12 4s12-1.8 12-4" />
  </svg>
);
export const PictoFryer = (p: P) => (
  <svg {...base} viewBox="0 0 48 48" width={48} height={48} strokeWidth={1.5} {...p}>
    <path d="M8 22h32l-3 18H11L8 22z" /><path d="M8 22l-3-4h38l-3 4" />
    <path d="M40 17l6-6M16 14v-4M24 14v-6M32 14v-4" /><path d="M14 30h20" />
  </svg>
);
export const PictoDrop = (p: P) => (
  <svg {...base} viewBox="0 0 48 48" width={48} height={48} strokeWidth={1.5} {...p}>
    <path d="M24 5c4 8 13 14 13 24a13 13 0 0 1-26 0C11 19 20 13 24 5z" /><path d="M18 31a6 6 0 0 0 5 5" />
  </svg>
);
export const PictoCalendar = (p: P) => (
  <svg {...base} viewBox="0 0 48 48" width={48} height={48} strokeWidth={1.5} {...p}>
    <rect x="6" y="10" width="36" height="32" rx="2" /><path d="M6 19h36M15 6v8M33 6v8" />
    <path d="M14 27h6M22 27h6M30 27h4M14 34h6M22 34h6" />
  </svg>
);
export const PictoKitchen = (p: P) => (
  <svg {...base} viewBox="0 0 48 48" width={48} height={48} strokeWidth={1.5} {...p}>
    <path d="M10 40V20a14 14 0 0 1 28 0v20" /><path d="M6 40h36M18 40V26h12v14" /><path d="M24 6v4" />
  </svg>
);

export const IconLock = (p: P) => (
  <svg {...base} {...p}><rect x="4.5" y="10.5" width="15" height="10" rx="1.5" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.5v2.5" /></svg>
);
export const IconEye = (p: P) => (
  <svg {...base} {...p}><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" /></svg>
);
export const IconEyeOff = (p: P) => (
  <svg {...base} {...p}><path d="M3 3l18 18M10.6 6a9.5 9.5 0 0 1 1.4-.1c6 0 9.5 6.1 9.5 6.1a16 16 0 0 1-3.2 3.9M6.6 7.7A15.7 15.7 0 0 0 2.5 12S6 18.5 12 18.5a9 9 0 0 0 3.4-.7M9.9 9.9a3 3 0 0 0 4.2 4.2" /></svg>
);
export const IconShield = (p: P) => (
  <svg {...base} {...p}><path d="M12 3l7.5 2.8v5.6c0 4.6-3.1 8.1-7.5 9.6-4.4-1.5-7.5-5-7.5-9.6V5.8L12 3z" /><path d="M8.8 12l2.2 2.2 4.2-4.4" /></svg>
);
export const IconInbox = (p: P) => (
  <svg {...base} {...p}><path d="M3.5 13.5l2.4-7a1.5 1.5 0 0 1 1.4-1h9.4a1.5 1.5 0 0 1 1.4 1l2.4 7v4a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5v-4z" /><path d="M3.5 13.5h4.2l1 2h6.6l1-2h4.2" /></svg>
);
export const IconUsers = (p: P) => (
  <svg {...base} {...p}><circle cx="9" cy="8.5" r="3.2" /><path d="M2.8 19c.4-3.2 3-5 6.2-5s5.8 1.8 6.2 5M16 5.6a3.2 3.2 0 0 1 0 5.8M18 14.4c1.8.6 3 2.1 3.2 4.6" /></svg>
);
export const IconTruckless = (p: P) => (
  <svg {...base} {...p}><rect x="3.5" y="5" width="17" height="15" rx="1.5" /><path d="M3.5 10h17M8 3v4M16 3v4M8 14h3M8 17h6" /></svg>
);
