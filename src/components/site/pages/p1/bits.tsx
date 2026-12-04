import Link from 'next/link';
import type { ReactNode } from 'react';
import { IconCheck } from '@/components/ui/icons';

/** Brotkrumen (hell oder dunkel) */
export function Crumbs({ crumbs, tone = 'dark' }: { crumbs: { name: string; path: string }[]; tone?: 'dark' | 'light' | 'gold' }) {
  const base = tone === 'dark' ? 'text-ink-300 hover:text-gold-300' : tone === 'gold' ? 'font-medium text-ink-950 underline underline-offset-4 hover:no-underline' : 'text-ink-700 hover:text-ink-950';
  return (
    <nav aria-label="Brotkrumen" className={`text-sm ${tone === 'dark' ? 'text-ink-300' : tone === 'gold' ? 'text-ink-950' : 'text-ink-700'}`}>
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {crumbs.map((c, i) => (
          <li key={c.path} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden="true">/</span>}
            {i === crumbs.length - 1 ? (
              <span aria-current="page" className={tone === 'dark' ? 'text-ivory-100' : 'font-bold text-ink-950'}>
                {c.name}
              </span>
            ) : (
              <Link href={c.path} className={base}>
                {c.name}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Goldenes Häkchen im Quadrat (Checklisten) */
export function Tick({ tone = 'gold' }: { tone?: 'gold' | 'dark' }) {
  return (
    <span aria-hidden="true" className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center ${tone === 'gold' ? 'bg-gold-500 text-ink-950' : 'bg-ink-950 text-gold-400'}`}>
      <IconCheck width={15} height={15} strokeWidth={2.8} />
    </span>
  );
}

/**
 * Dekorativer „Regler“ für die Wert-Faktoren (keine Messwerte, nur Gestaltung): Schiene mit Marke.
 * `pos` in Prozent (0–100) rein gestalterisch.
 */
export function FactorTrack({ pos }: { pos: number }) {
  return (
    <svg viewBox="0 0 120 20" className="mt-5 h-5 w-full" aria-hidden="true" preserveAspectRatio="none">
      <rect x="0" y="9" width="120" height="2" fill="#4d4b46" />
      {[0, 30, 60, 90, 120].map((x) => (
        <rect key={x} x={Math.min(x, 119)} y="5" width="1" height="10" fill="#66635d" />
      ))}
      <rect x="0" y="9" width={(pos / 100) * 120} height="2" fill="#d4a017" />
      <rect x={(pos / 100) * 120 - 4} y="3" width="8" height="14" fill="#d4a017" />
    </svg>
  );
}

/** Feine Linienstruktur als ruhiger Hintergrund für dunkle Heroes (reine CSS-Linien, keine Verläufe) */
export function HairlineBg({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(242,204,96,0.06)_1px,transparent_1px)] bg-[size:7rem_100%] ${className}`}
    />
  );
}

/** Nummerierte große Outline-Ziffer */
export function BigNum({ n, className = '', tone = 'dark' }: { n: number; className?: string; tone?: 'dark' | 'gold' }) {
  return (
    <span
      aria-hidden="true"
      className={`num-tabular font-display font-extrabold leading-none text-transparent ${tone === 'gold' ? '[-webkit-text-stroke:1.5px_#f2cc60]' : '[-webkit-text-stroke:1.5px_#191919]'} ${className}`}
    >
      {String(n).padStart(2, '0')}
    </span>
  );
}

export function Narrow({ children }: { children: ReactNode }) {
  return <div className="mx-auto max-w-3xl">{children}</div>;
}
