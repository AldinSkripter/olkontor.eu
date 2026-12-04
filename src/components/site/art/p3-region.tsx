import { DROP_PATH } from '@/components/brand/geometry';

const C = { gold: '#d4a017', lg: '#f2cc60', ink: '#191919', mute: '#a19d93', ivory: '#f3eedf' };

const PIN_SPOTS: [number, number][] = [
  [262, 236],
  [176, 318],
  [350, 330],
  [232, 408],
  [330, 196],
  [140, 220],
];

/**
 * Einsatzgebiet: abstrakte Höhenlinien mit Standortmarkern (bewusst KEINE Landkarte).
 * Marker und Beschriftungen entstehen ausschließlich aus den bestätigten Gebieten.
 */
export function RegionMap({ names, region }: { names: string[]; region: string }) {
  const pins = names.slice(0, PIN_SPOTS.length);
  return (
    <svg viewBox="0 40 520 480" role="img" aria-label={`Schematische Darstellung des Einsatzgebiets ${region}${pins.length ? `: ${pins.join(', ')}` : ''}`} className="h-auto w-full">
      <g fill="none" stroke={C.lg}>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <path
            key={i}
            d={`M${64 + i * 17} ${300 - i * 6}C${74 + i * 13} ${112 + i * 22} ${226 - i * 8} ${62 + i * 16} ${330 + i * 6} ${104 + i * 18}S${470 - i * 18} ${300} ${424 - i * 12} ${402 - i * 10}S${200 + i * 10} ${506 - i * 14} ${116 + i * 12} ${436 - i * 10}S${58 + i * 17} ${340 - i * 6} ${64 + i * 17} ${300 - i * 6}Z`}
            strokeWidth="1.5"
            strokeOpacity={0.1 + i * 0.045}
          />
        ))}
      </g>
      {pins.length === 0 && (
        <g>
          <circle cx="262" cy="290" r="62" fill={C.gold} opacity="0.14" className="anim-ripple" />
          <circle cx="262" cy="290" r="62" fill="none" stroke={C.gold} strokeWidth="2" strokeDasharray="3 7" />
          <g transform="translate(262 276) scale(0.7) translate(-32 -3)">
            <path d={DROP_PATH} fill={C.gold} />
          </g>
          <text x="262" y="346" textAnchor="middle" fill={C.ivory} fontSize="21" fontWeight="700" style={{ fontFamily: 'var(--font-display), sans-serif', letterSpacing: '-0.01em' }}>
            {region}
          </text>
        </g>
      )}
      {pins.map((name, i) => {
        const [x, y] = PIN_SPOTS[i];
        const right = x > 200;
        return (
          <g key={name} transform={`translate(${x} ${y})`}>
            <circle r="22" fill={C.gold} opacity="0.16" className="anim-ripple" style={{ animationDelay: `${i * 0.8}s` }} />
            <path d="M0 8c-9-9-14-16-14-23a14 14 0 0 1 28 0c0 7-5 14-14 23z" fill={C.gold} transform="translate(0 -4)" />
            <circle cy="-19" r="5" fill={C.ink} />
            <text x={right ? 22 : -22} y="-14" textAnchor={right ? 'start' : 'end'} fill={C.ivory} fontSize="17" fontWeight="700" style={{ fontFamily: 'var(--font-sans), sans-serif' }}>
              {name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
