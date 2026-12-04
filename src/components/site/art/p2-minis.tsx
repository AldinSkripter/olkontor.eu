import type { ReactNode } from 'react';
import { DROP_PATH } from '@/components/brand/geometry';

/**
 * Kleine Illustrationen (240 × 150) für Karten und Diagramme der Zielgruppenseiten.
 * Gleicher Stil wie die große Bibliothek (art/index.tsx): flach, Anthrazit, Gold als Akzent.
 */
const C = { ink: '#191919', a: '#2c2b28', b: '#3a3936', c: '#4a4843', d: '#5a5750', gold: '#d4a017', lg: '#f2cc60', amber: '#b87a16', ivory: '#f3eedf', mute: '#a19d93' };

function Mini({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <svg viewBox="0 0 240 150" className="h-full w-full" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} preserveAspectRatio="xMidYMax meet">
      <ellipse cx="120" cy="140" rx="96" ry="6" fill="#000" opacity="0.35" />
      {children}
    </svg>
  );
}

export function MiniRestaurant({ label }: { label?: string }) {
  return (
    <Mini label={label}>
      <path d="M52 14h136l16 40H36z" fill={C.b} stroke={C.c} strokeWidth="1.5" />
      <path d="M62 26h116M56 38h128" stroke={C.a} strokeWidth="3" />
      <rect x="36" y="54" width="168" height="7" fill={C.a} stroke={C.c} strokeWidth="1.5" />
      <rect x="40" y="96" width="160" height="44" rx="3" fill={C.b} stroke={C.c} strokeWidth="1.5" />
      <rect x="40" y="96" width="160" height="8" fill={C.a} />
      {[70, 120, 170].map((x) => (
        <circle key={x} cx={x} cy="118" r="7" fill={C.ink} stroke={C.gold} strokeWidth="2" />
      ))}
      <ellipse cx="82" cy="90" rx="38" ry="7" fill={C.ink} stroke={C.d} strokeWidth="1.5" />
      <ellipse cx="82" cy="91" rx="31" ry="5" fill={C.gold} />
      <path d="M120 90l40-6" stroke={C.ink} strokeWidth="6" strokeLinecap="round" />
      <path d="M150 96c0-28 14-42 32-42s32 14 32 42z" fill={C.ivory} stroke={C.mute} strokeWidth="1.5" transform="translate(-6 0)" />
      <circle cx="170" cy="50" r="4" fill={C.gold} />
    </Mini>
  );
}

export function MiniHotel({ label }: { label?: string }) {
  const lit = new Set(['0-1', '1-3', '2-0', '0-4', '2-2']);
  return (
    <Mini label={label}>
      <rect x="44" y="10" width="152" height="130" fill={C.b} stroke={C.c} strokeWidth="1.5" />
      <rect x="44" y="10" width="152" height="8" fill={C.a} />
      <rect x="96" y="2" width="48" height="10" fill={C.a} stroke={C.c} strokeWidth="1.5" />
      <rect x="104" y="5" width="32" height="3" fill={C.gold} />
      {[0, 1, 2].map((r) =>
        [0, 1, 2, 3, 4].map((c) => (
          <rect key={`${r}-${c}`} x={56 + c * 28} y={26 + r * 26} width="16" height="18" rx="1" fill={lit.has(`${r}-${c}`) ? C.gold : C.ink} stroke={C.c} strokeWidth="1" />
        )),
      )}
      <rect x="104" y="104" width="32" height="36" fill={C.ink} stroke={C.d} strokeWidth="1.5" />
      <path d="M96 104h48l6-12H90z" fill={C.gold} />
    </Mini>
  );
}

export function MiniSnack({ label }: { label?: string }) {
  return (
    <Mini label={label}>
      <path d="M34 30h172l10 34H24z" fill={C.ivory} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <path key={i} d={`M${34 + i * 28.7} 30h14.3l-2 34h-14.3z`} fill={i % 2 ? C.gold : C.ink} />
      ))}
      <rect x="40" y="26" width="6" height="114" fill={C.a} />
      <rect x="194" y="26" width="6" height="114" fill={C.a} />
      <rect x="46" y="64" width="148" height="46" fill={C.b} />
      <rect x="56" y="72" width="56" height="32" rx="1" fill={C.ink} stroke={C.d} strokeWidth="1.5" />
      <path d="M64 82h38M64 90h28" stroke={C.ivory} strokeWidth="2" opacity="0.8" />
      <rect x="128" y="76" width="40" height="28" rx="2" fill={C.a} stroke={C.c} strokeWidth="1.5" />
      <ellipse cx="148" cy="77" rx="16" ry="4" fill={C.gold} />
      <rect x="36" y="110" width="168" height="30" rx="2" fill={C.a} stroke={C.c} strokeWidth="1.5" />
      <rect x="32" y="106" width="176" height="7" rx="2" fill={C.ivory} />
    </Mini>
  );
}

export function MiniBigKitchen({ label }: { label?: string }) {
  return (
    <Mini label={label}>
      <path d="M20 8h200l10 28H10z" fill={C.b} stroke={C.c} strokeWidth="1.5" />
      <path d="M34 20h172" stroke={C.a} strokeWidth="3" />
      {[0, 1, 2].map((i) => {
        const x = 24 + i * 68;
        return (
          <g key={i}>
            <rect x={x} y="86" width="56" height="54" rx="3" fill={C.b} stroke={C.c} strokeWidth="1.5" />
            <ellipse cx={x + 28} cy="62" rx="26" ry="6" fill={C.ink} stroke={C.d} strokeWidth="1.5" />
            <path d={`M${x + 2} 62v20q26 9 52 0V62`} fill={C.a} stroke={C.d} strokeWidth="1.5" />
            <ellipse cx={x + 28} cy="63" rx="22" ry="4" fill={i === 1 ? C.gold : C.c} />
            <circle cx={x + 18} cy="100" r="4" fill={C.ink} stroke={C.gold} strokeWidth="1.5" />
            <circle cx={x + 38} cy="100" r="4" fill={C.ink} stroke={C.gold} strokeWidth="1.5" />
          </g>
        );
      })}
    </Mini>
  );
}

export function MiniDrop({ label }: { label?: string }) {
  return (
    <Mini label={label}>
      <g transform="translate(120 24) scale(1.6) translate(-32 -3)">
        <path d={DROP_PATH} fill={C.gold} />
      </g>
    </Mini>
  );
}

/** Zuordnung Seitenpfad → Mini-Motiv (Fallback: Tropfen) */
export function MiniForHref({ href }: { href: string }) {
  if (href.startsWith('/restaurants')) return <MiniRestaurant />;
  if (href.startsWith('/hotels')) return <MiniHotel />;
  if (href.startsWith('/imbisse')) return <MiniSnack />;
  if (href.startsWith('/grosskuechen')) return <MiniBigKitchen />;
  return <MiniDrop />;
}
