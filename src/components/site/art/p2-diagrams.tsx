import { DISK_PATH, DOTS, HOLE_PATH } from '@/components/brand/geometry';

const C = { ink: '#191919', a: '#2c2b28', b: '#3a3936', c: '#4a4843', d: '#5a5750', gold: '#d4a017', lg: '#f2cc60', amber: '#b87a16', ivory: '#f3eedf', mute: '#a19d93', line: '#cfc9bb' };

/** Breites, ruhiges Küchenmotiv (Großküche) für den Seitenkopf, 1200 × 320 */
export function BigKitchenWide() {
  const kettles = [0, 1, 2, 3, 4];
  return (
    <svg viewBox="0 0 1200 320" className="block h-auto w-full" role="img" aria-label="Illustration: Großküche mit fünf Kochkesseln unter einer langen Abzugshaube">
      <rect width="1200" height="320" fill={C.ink} />
      <g stroke="#f2cc60" strokeOpacity="0.07" fill="none">
        {[160, 240, 320, 400].map((r) => (
          <circle key={r} cx="600" cy="360" r={r} />
        ))}
      </g>
      {/* Haube */}
      <path d="M40 18h1120l30 62H10z" fill={C.b} stroke={C.c} strokeWidth="2" />
      {[44, 62].map((y) => (
        <path key={y} d={`M80 ${y}h1040`} stroke={C.a} strokeWidth="5" />
      ))}
      <rect x="10" y="80" width="1180" height="10" fill={C.a} stroke={C.c} strokeWidth="2" />
      {[210, 600, 990].map((x) => (
        <rect key={x} x={x - 24} y="0" width="48" height="18" fill={C.a} stroke={C.c} strokeWidth="2" />
      ))}
      {/* Kessel */}
      {kettles.map((i) => {
        const x = 70 + i * 220;
        return (
          <g key={i}>
            <rect x={x} y="196" width="170" height="108" rx="4" fill={C.b} stroke={C.c} strokeWidth="2" />
            <rect x={x} y="196" width="170" height="14" fill={C.a} />
            <ellipse cx={x + 85} cy="156" rx="76" ry="13" fill={C.ink} stroke={C.d} strokeWidth="2" />
            <path d={`M${x + 9} 156v32q76 22 152 0v-32`} fill={C.a} stroke={C.d} strokeWidth="2" />
            <ellipse cx={x + 85} cy="158" rx="66" ry="9" fill={i === 2 ? C.gold : C.c} />
            <path d={`M${x - 6} 172h14M${x + 162} 172h14`} stroke={C.mute} strokeWidth="6" strokeLinecap="round" />
            <circle cx={x + 52} cy="238" r="9" fill={C.ink} stroke={C.gold} strokeWidth="2.5" />
            <circle cx={x + 118} cy="238" r="9" fill={C.ink} stroke={C.gold} strokeWidth="2.5" />
            <rect x={x + 22} y="262" width="126" height="30" rx="2" fill="none" stroke={C.c} strokeWidth="2" />
          </g>
        );
      })}
      <rect x="0" y="304" width="1200" height="16" fill="#000" opacity="0.35" />
    </svg>
  );
}

function SymbolMark({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) translate(-32 -28)`}>
      <path d={`${DISK_PATH} ${HOLE_PATH}`} fill={C.gold} fillRule="evenodd" />
      {DOTS.map((d) => (
        <circle key={d.cx} cx={d.cx} cy={d.cy} r={d.r} fill={C.lg} />
      ))}
    </g>
  );
}

type FlowProps = { kitchens: string[]; collect: string; pickup: string; caption: string };

function KitchenBox({ x, y, w, h, label, size }: { x: number; y: number; w: number; h: number; label: string; size: number }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={C.b} stroke={C.c} strokeWidth="2" />
      <rect x={x} y={y} width={w} height="5" fill={C.gold} />
      <text x={x + w / 2} y={y + h / 2 + size * 0.35 + 2} textAnchor="middle" fontSize={size} fontWeight={700} fill={C.ivory} style={{ fontFamily: 'var(--font-sans), sans-serif' }}>
        {label}
      </text>
    </g>
  );
}

function Barrel({ cx, cy, s }: { cx: number; cy: number; s: number }) {
  return (
    <g transform={`translate(${cx} ${cy}) scale(${s})`}>
      <path d="M-34 -30C-38 0 -38 30 -34 54Q0 64 34 54C38 30 38 0 34 -30Z" fill={C.a} stroke={C.d} strokeWidth="2" />
      <ellipse cx="0" cy="-30" rx="34" ry="9" fill={C.b} stroke={C.d} strokeWidth="2" />
      <ellipse cx="0" cy="-29" rx="28" ry="6" fill={C.gold} />
      <path d="M-37 -6Q0 6 37 -6M-37 30Q0 42 37 30" fill="none" stroke={C.gold} strokeWidth="2.5" />
    </g>
  );
}

/** „Mehrere Küchen, eine Abholung“ – waagerechte Fassung (ab Tablet) */
export function HotelFlowWide({ kitchens, collect, pickup, caption }: FlowProps) {
  const ys = [26, 134, 242];
  return (
    <svg viewBox="0 0 920 372" className="h-auto w-full" role="img" aria-label={caption}>
      {kitchens.slice(0, 3).map((k, i) => (
        <g key={k + i}>
          <KitchenBox x={20} y={ys[i]} w={250} h={80} label={k} size={26} />
          <path d={`M270 ${ys[i] + 40}H350C400 ${ys[i] + 40} 400 186 450 186`} fill="none" stroke={C.gold} strokeWidth="2.5" strokeDasharray="7 6" />
        </g>
      ))}
      <circle cx="476" cy="186" r="84" fill="none" stroke={C.gold} strokeOpacity="0.25" />
      <Barrel cx={476} cy={178} s={1.5} />
      <text x="476" y="302" textAnchor="middle" fontSize="24" fontWeight={700} fill={C.ivory} style={{ fontFamily: 'var(--font-sans), sans-serif' }}>
        {collect}
      </text>
      <path d="M580 186H690" stroke={C.gold} strokeWidth="3" />
      <path d="M680 174l16 12-16 12" fill="none" stroke={C.gold} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="790" cy="186" r="84" fill={C.b} stroke={C.gold} strokeWidth="2.5" />
      <SymbolMark x={790} y={176} s={1.3} />
      <text x="790" y="302" textAnchor="middle" fontSize="24" fontWeight={700} fill={C.ivory} style={{ fontFamily: 'var(--font-sans), sans-serif' }}>
        {pickup}
      </text>
    </svg>
  );
}

/** Senkrechte Fassung für schmale Bildschirme */
export function HotelFlowTall({ kitchens, collect, pickup, caption }: FlowProps) {
  const xs = [14, 124, 234];
  return (
    <svg viewBox="0 0 360 560" className="mx-auto h-auto w-full max-w-sm" role="img" aria-label={caption}>
      {kitchens.slice(0, 3).map((k, i) => (
        <g key={k + i}>
          <KitchenBox x={xs[i]} y={10} w={112} h={72} label={k} size={k.length > 12 ? 12 : 15} />
          <path d={`M${xs[i] + 56} 82V120C${xs[i] + 56} 150 180 140 180 176`} fill="none" stroke={C.gold} strokeWidth="2.5" strokeDasharray="6 5" />
        </g>
      ))}
      <Barrel cx={180} cy={222} s={1.2} />
      <text x="180" y="306" textAnchor="middle" fontSize="16" fontWeight={700} fill={C.ivory} style={{ fontFamily: 'var(--font-sans), sans-serif' }}>
        {collect}
      </text>
      <path d="M180 322V384" stroke={C.gold} strokeWidth="3" />
      <path d="M168 374l12 16 12-16" fill="none" stroke={C.gold} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="180" cy="458" r="64" fill={C.b} stroke={C.gold} strokeWidth="2.5" />
      <SymbolMark x={180} y={450} s={1.05} />
      <text x="180" y="548" textAnchor="middle" fontSize="16" fontWeight={700} fill={C.ivory} style={{ fontFamily: 'var(--font-sans), sans-serif' }}>
        {pickup}
      </text>
    </svg>
  );
}

/** Kantine: Wochenraster mit Schließzeiten (grau schraffiert) und Abholtermin (Gold) – nur Prinzipdarstellung */
export function SchoolCalendar() {
  const closed = new Set([7, 8, 9, 10, 11, 17, 18, 19]);
  const pick = new Set([4, 14]);
  return (
    <svg viewBox="0 0 260 150" className="h-auto w-full" aria-hidden="true">
      <defs>
        <pattern id="p2hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="#e4ddcd" />
          <rect width="2" height="6" fill="#a19d93" />
        </pattern>
      </defs>
      {['Mo', 'Di', 'Mi', 'Do', 'Fr'].map((d, i) => (
        <text key={d} x={30 + i * 44 + 17} y="14" textAnchor="middle" fontSize="11" fontWeight={700} fill={C.d} style={{ fontFamily: 'var(--font-sans), sans-serif' }}>
          {d}
        </text>
      ))}
      {Array.from({ length: 20 }, (_, n) => {
        const col = n % 5;
        const row = Math.floor(n / 5);
        const x = 30 + col * 44;
        const y = 22 + row * 32;
        return (
          <g key={n}>
            <rect x={x} y={y} width="34" height="26" fill={closed.has(n) ? 'url(#p2hatch)' : '#fff'} stroke={C.line} strokeWidth="1.5" />
            {pick.has(n) && (
              <>
                <rect x={x} y={y} width="34" height="26" fill={C.gold} />
                <path d={`M${x + 17} ${y + 5}c3 5 8 8 8 13a8 8 0 0 1-16 0c0-5 5-8 8-13z`} fill={C.ink} />
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** Catering: Veranstaltungen als Balken, Abholung danach (Gold) – Prinzipdarstellung */
export function EventTimeline() {
  const events = [
    { x: 14, w: 70, y: 22 },
    { x: 104, w: 46, y: 56 },
    { x: 170, w: 78, y: 22 },
  ];
  return (
    <svg viewBox="0 0 260 150" className="h-auto w-full" aria-hidden="true">
      <path d="M10 118H252" stroke={C.d} strokeWidth="2" />
      {[14, 64, 114, 164, 214].map((x) => (
        <path key={x} d={`M${x} 114v8`} stroke={C.d} strokeWidth="2" />
      ))}
      {events.map((e, i) => (
        <g key={i}>
          <rect x={e.x} y={e.y} width={e.w} height="26" fill={C.ink} />
          <rect x={e.x} y={e.y} width="4" height="26" fill={C.gold} />
          <path d={`M${e.x + e.w + 6} ${e.y + 13}h10`} stroke={C.mute} strokeWidth="2" strokeDasharray="3 3" />
        </g>
      ))}
      {[96, 160].map((x, i) => (
        <g key={x} transform={`translate(${x} ${96 - i * 2})`}>
          <path d="M0 0c4 6 10 10 10 16a10 10 0 0 1-20 0c0-6 6-10 10-16z" fill={C.gold} />
          <path d="M0 -4V-14" stroke={C.gold} strokeWidth="0" />
        </g>
      ))}
    </svg>
  );
}
