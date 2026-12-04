import { DROP_PATH } from '@/components/brand/geometry';

const C = { gold: '#d4a017', lg: '#f2cc60', ink: '#191919', a: '#2c2b28', b: '#3a3936', c: '#4a4843', d: '#5a5750', mute: '#66635d', ivory: '#f3eedf' };

const Frame = ({ children, label }: { children: React.ReactNode; label: string }) => (
  <svg viewBox="0 0 200 160" role="img" aria-label={label} className="h-auto w-full max-w-[13rem]">
    {children}
  </svg>
);

/** 1) Abflussgitter, durchgestrichen */
export function DrainArt() {
  return (
    <Frame label="Abfluss mit Gitter, durchgestrichen: Altspeiseöl gehört nicht in den Abfluss">
      <ellipse cx="100" cy="146" rx="70" ry="7" fill="#000" opacity="0.12" />
      <circle cx="100" cy="78" r="58" fill={C.a} stroke={C.c} strokeWidth="3" />
      <circle cx="100" cy="78" r="44" fill={C.ink} stroke={C.d} strokeWidth="2" />
      {[-30, -15, 0, 15, 30].map((dx) => (
        <line key={dx} x1={100 + dx} y1={78 - Math.sqrt(1936 - dx * dx) + 4} x2={100 + dx} y2={78 + Math.sqrt(1936 - dx * dx) - 4} stroke={C.d} strokeWidth="4" strokeLinecap="round" />
      ))}
      <g transform="translate(100 24) scale(0.34) translate(-32 -3)">
        <path d={DROP_PATH} fill={C.gold} />
      </g>
      <line x1="38" y1="132" x2="162" y2="24" stroke={C.gold} strokeWidth="9" strokeLinecap="round" />
      <line x1="38" y1="132" x2="162" y2="24" stroke={C.ink} strokeWidth="2" strokeLinecap="round" opacity="0.4" />
    </Frame>
  );
}

/** 2) Sammelbehälter mit Tropfen */
export function ContainerDropArt() {
  return (
    <Frame label="Sammelbehälter mit einem Öltropfen: Altspeiseöl als Reststoff mit Wert">
      <ellipse cx="100" cy="148" rx="62" ry="7" fill="#000" opacity="0.12" />
      <path d="M52 56C48 88 48 118 52 142Q100 154 148 142C152 118 152 88 148 56Z" fill={C.a} stroke={C.c} strokeWidth="2.5" />
      <ellipse cx="100" cy="56" rx="48" ry="13" fill={C.b} stroke={C.d} strokeWidth="2" />
      <ellipse cx="100" cy="58" rx="40" ry="9" fill={C.gold} />
      <path d="M50 80Q100 94 150 80M49 118Q100 132 151 118" fill="none" stroke={C.c} strokeWidth="5" />
      <path d="M50 99Q100 113 150 99" fill="none" stroke={C.gold} strokeWidth="2" />
      <g transform="translate(100 18) scale(0.52) translate(-32 -3)">
        <path d={DROP_PATH} fill={C.gold} className="anim-drip" />
      </g>
    </Frame>
  );
}

/** 3) Kreislauf-Pfeile mit Tropfen (Verwertung, ohne konkrete Aussage zu Verfahren) */
export function LoopArt() {
  return (
    <Frame label="Kreislaufpfeile um einen Tropfen: getrennt gesammeltes Öl kann verwertet werden">
      <ellipse cx="100" cy="148" rx="62" ry="7" fill="#000" opacity="0.12" />
      <circle cx="100" cy="76" r="56" fill="none" stroke={C.a} strokeWidth="2" strokeDasharray="2 7" />
      <path d="M44 76a56 56 0 0 1 92-43" fill="none" stroke={C.gold} strokeWidth="9" strokeLinecap="round" />
      <path d="M146 20l-8 20 22 2z" fill={C.gold} stroke={C.gold} strokeWidth="2" strokeLinejoin="round" transform="translate(-4 -2)" />
      <path d="M156 76a56 56 0 0 1-92 43" fill="none" stroke={C.a} strokeWidth="9" strokeLinecap="round" />
      <path d="M54 132l8-20-22-2z" fill={C.a} stroke={C.a} strokeWidth="2" strokeLinejoin="round" transform="translate(4 2)" />
      <g transform="translate(100 78) scale(0.72) translate(-32 -38)">
        <path d={DROP_PATH} fill={C.gold} />
      </g>
    </Frame>
  );
}
