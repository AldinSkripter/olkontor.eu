import { DISK_PATH, DOTS, DROP_PATH, HOLE_PATH } from '@/components/brand/geometry';
import { WORDMARK_PATHS as WM } from '@/components/brand/wordmark-paths';

/** Symbol (Ö-Scheibe mit Tropfen-Punze) als Gruppe an Position x/y, Skalierung s (Originalgröße 48 × 59) */
function Symbol({ x, y, s, ink = '#191919', gold = '#d4a017' }: { x: number; y: number; s: number; ink?: string; gold?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) translate(-8 -4.7)`}>
      <path d={`${DISK_PATH} ${HOLE_PATH}`} fill={gold} fillRule="evenodd" />
      {DOTS.map((d) => (
        <circle key={d.cx} cx={d.cx} cy={d.cy} r={d.r} fill={ink} />
      ))}
    </g>
  );
}

/** Wölbung der Fassvorderseite: gleiche Kurve wie die Spannringe (Senke in der Mitte) */
const CX = 220;
const R = 128; // Zylinderradius in Zeichnungseinheiten
const sag = (x: number) => 17 * (1 - ((x - CX) / R) ** 2);
const slopeAt = (x: number) => (-34 * (x - CX)) / (R * R);
/** Lineare Position u (entlang der Oberfläche) → Bildschirm-x auf dem Zylinder */
const toX = (u: number) => CX + R * Math.sin(u / R);

const LABEL = { half: 82, top: 318, bottom: 424 };

function edge(yBase: number, from: number, to: number, step = 6) {
  const pts: string[] = [];
  const dir = from < to ? 1 : -1;
  for (let u = from; dir > 0 ? u <= to + 0.01 : u >= to - 0.01; u += step * dir) {
    const x = toX(u);
    pts.push(`${x.toFixed(1)} ${(yBase + sag(x)).toFixed(1)}`);
  }
  return pts;
}

const labelOutline = (() => {
  const top = edge(LABEL.top, -LABEL.half, LABEL.half);
  // rechte untere Ecke abgeschnitten (hier hebt sich das Etikett leicht ab)
  const bottom = edge(LABEL.bottom, LABEL.half - 16, -LABEL.half);
  const xr = toX(LABEL.half);
  const yr = LABEL.bottom + sag(xr);
  const cut = [`${xr.toFixed(1)} ${(yr - 15).toFixed(1)}`];
  return `M${[...top, ...cut, ...bottom].join(' L')} Z`;
})();

const peel = (() => {
  const xr = toX(LABEL.half);
  const yr = LABEL.bottom + sag(xr);
  const xb = toX(LABEL.half - 16);
  const yb = LABEL.bottom + sag(xb);
  // aufgeklappter Zipfel (Rückseite des Papiers, heller/grauer) + Schatten darunter
  return {
    flap: `M${xr.toFixed(1)} ${(yr - 15).toFixed(1)} L${xb.toFixed(1)} ${yb.toFixed(1)} L${(xr + 3).toFixed(1)} ${(yr + 2).toFixed(1)} Z`,
    shadow: `M${xr.toFixed(1)} ${(yr - 15).toFixed(1)} L${xb.toFixed(1)} ${yb.toFixed(1)} L${(xr - 4).toFixed(1)} ${(yr + 8).toFixed(1)} Z`,
  };
})();

/** Ein Buchstabe der Wortmarke, auf den Zylinder abgebildet (Position, Neigung, seitliche Stauchung) */
function CurvedGlyph({ d, gx, gy, uc, yText, scale, fill }: { d: string; gx: number; gy: number; uc: number; yText: number; scale: number; fill: string }) {
  const x = toX(uc);
  const y = yText + sag(x);
  const rot = (Math.atan(slopeAt(x)) * 180) / Math.PI;
  const sx = Math.cos(uc / R);
  return <path d={d} fill={fill} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${rot.toFixed(2)}) scale(${(scale * sx).toFixed(3)} ${scale}) translate(${-gx} ${-gy})`} />;
}

function BarrelLabel() {
  const scale = 0.5;
  const g = WM.glyphs;
  const k = g[2]; // „K“: flache Ober-/Unterkante → Referenz für die Mittellinie
  const gy = (k.minY + k.maxY) / 2;
  const yText = 372;
  const uOf = (cx: number) => (cx - WM.width / 2) * scale;
  const barU = uOf(WM.bar.x + WM.bar.w / 2);
  const bx = toX(barU);
  const by = yText + sag(bx);
  const lineY = (u: number, y: number) => {
    const x = toX(u);
    return `${x.toFixed(1)} ${(y + sag(x)).toFixed(1)}`;
  };
  const pathLine = (u1: number, u2: number, y: number) => {
    const pts: string[] = [];
    for (let u = u1; u <= u2 + 0.01; u += 6) pts.push(lineY(u, y));
    return `M${pts.join(' L')}`;
  };
  return (
    <g>
      {/* weicher Schlagschatten auf dem Fass */}
      <path d={labelOutline} fill="#000" opacity="0.45" transform="translate(2.5 3.5)" filter="url(#labelBlur)" />
      {/* Papier */}
      <path d={labelOutline} fill="#f3eedf" />
      <path d={labelOutline} fill="url(#labelShade)" />
      <path d={labelOutline} fill="url(#paperGrain)" opacity="0.5" />
      {/* goldene Kopfleiste, der Wölbung folgend */}
      <path d={`${pathLine(-LABEL.half, LABEL.half, LABEL.top + 1.5)} L${lineY(LABEL.half, LABEL.top + 7)} ${[...Array(28)].map((_, i) => lineY(LABEL.half - i * 6, LABEL.top + 7)).join(' L')} Z`} fill="#d4a017" />
      {/* Symbol */}
      <Symbol x={CX - 12} y={338 + sag(CX) * 0.5} s={0.5} />
      {/* Wortmarke, Buchstabe für Buchstabe gekrümmt */}
      <g>
        {g.map((gl, i) => (
          <CurvedGlyph key={i} d={gl.d} gx={(gl.minX + gl.maxX) / 2} gy={gy} uc={uOf((gl.minX + gl.maxX) / 2)} yText={yText + 8} scale={scale} fill="#191919" />
        ))}
        <rect x={bx - (WM.bar.w * scale) / 2 * Math.cos(barU / R)} y={by + 8 - (WM.bar.h * scale) / 2} width={WM.bar.w * scale * Math.cos(barU / R)} height={WM.bar.h * scale} fill="#d4a017" transform={`rotate(${((Math.atan(slopeAt(bx)) * 180) / Math.PI).toFixed(2)} ${bx} ${by + 8})`} />
      </g>
      <path d={pathLine(-14, 14, 401)} stroke="#d4a017" strokeWidth="2" fill="none" />
      <path d={pathLine(-34, 34, 410)} stroke="#a19d93" strokeWidth="2.5" fill="none" />
      {/* Kantenlichter: oben hell, unten dunkel */}
      <path d={`M${edge(LABEL.top, -LABEL.half, LABEL.half).join(' L')}`} stroke="#fff" strokeOpacity="0.7" strokeWidth="1" fill="none" />
      <path d={`M${edge(LABEL.bottom, LABEL.half - 16, -LABEL.half).join(' L')}`} stroke="#000" strokeOpacity="0.22" strokeWidth="1" fill="none" />
      {/* leichte Wellen im Papier */}
      <path d={pathLine(-76, 76, 352)} stroke="#000" strokeOpacity="0.04" strokeWidth="6" fill="none" />
      {/* abgelöste Ecke */}
      <path d={peel.shadow} fill="#000" opacity="0.28" filter="url(#labelBlur)" />
      <path d={peel.flap} fill="#c9c2ae" />
      <path d={peel.flap} fill="url(#flapShade)" />
    </g>
  );
}

/** Eigens gezeichnete Illustration: beschriftetes Sammelfass, Kanister und fallende Öl-Tropfen (kein Stock-Foto). */
export function HeroArt({ className }: { className?: string }) {
  const drop = (x: number, y: number, s: number, delay = 0) => (
    <g transform={`translate(${x} ${y}) scale(${s}) translate(-32 -3)`}>
      <path d={DROP_PATH} fill="#d4a017" className="anim-drip" style={{ animationDelay: `${delay}s` }} />
    </g>
  );
  return (
    <svg
      viewBox="0 0 520 560"
      className={className}
      role="img"
      aria-label="Illustration: Sammelfass mit der Aufschrift Öl-Kontor und Kanister für gebrauchtes Speiseöl, darüber fallen Öltropfen"
    >
      <defs>
        <linearGradient id="barrelShade" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.09" />
          <stop offset="0.22" stopColor="#ffffff" stopOpacity="0.02" />
          <stop offset="0.7" stopColor="#000000" stopOpacity="0" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.28" />
        </linearGradient>
        <linearGradient id="labelShade" x1="145" x2="295" y1="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#000" stopOpacity="0.26" />
          <stop offset="0.22" stopColor="#000" stopOpacity="0.04" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.12" />
          <stop offset="0.78" stopColor="#000" stopOpacity="0.05" />
          <stop offset="1" stopColor="#000" stopOpacity="0.3" />
        </linearGradient>
        <linearGradient id="flapShade" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.5" />
          <stop offset="1" stopColor="#000" stopOpacity="0.25" />
        </linearGradient>
        <filter id="labelBlur" x="-10%" y="-10%" width="120%" height="130%"><feGaussianBlur stdDeviation="2" /></filter>
        <pattern id="paperGrain" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="0.5" fill="#8a7f66" opacity="0.35" /><circle cx="4" cy="4" r="0.4" fill="#8a7f66" opacity="0.25" /></pattern>
        <clipPath id="barrelClip">
          <path d="M104 248C94 332 94 432 104 508Q220 538 336 508C346 432 346 332 336 248Z" />
        </clipPath>
        <clipPath id="canClip">
          <path d="M366 404h80a9 9 0 0 1 9 9v90a9 9 0 0 1-9 9h-80a9 9 0 0 1-9-9v-90a9 9 0 0 1 9-9z" />
        </clipPath>
      </defs>

      {/* Ringe & feine Markierungen */}
      <g fill="none" stroke="#f2cc60">
        <circle cx="232" cy="300" r="238" strokeOpacity="0.13" />
        <circle cx="232" cy="300" r="178" strokeOpacity="0.1" />
        <circle cx="232" cy="300" r="118" strokeOpacity="0.08" />
      </g>
      <g stroke="#f2cc60" strokeOpacity="0.28" strokeWidth="1.5">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <path key={i} d={`M58 ${290 + i * 36}h${i % 2 ? 10 : 18}`} />
        ))}
      </g>
      <ellipse cx="246" cy="524" rx="224" ry="14" fill="#000" opacity="0.4" />

      {/* FASS */}
      <g>
        <path d="M104 248C94 332 94 432 104 508Q220 538 336 508C346 432 346 332 336 248Z" fill="#2c2b28" stroke="#4a4843" strokeWidth="2" />
        <g clipPath="url(#barrelClip)">
          <rect x="90" y="240" width="260" height="300" fill="url(#barrelShade)" />
          {/* Spannringe */}
          <path d="M92 282Q220 316 348 282" fill="none" stroke="#3f3d39" strokeWidth="14" />
          <path d="M92 276Q220 310 348 276" fill="none" stroke="#5a5750" strokeWidth="2" />
          <path d="M92 478Q220 514 348 478" fill="none" stroke="#3f3d39" strokeWidth="14" />
          <path d="M92 472Q220 508 348 472" fill="none" stroke="#5a5750" strokeWidth="2" />
          <path d="M90 306Q220 340 350 306M90 450Q220 484 350 450" fill="none" stroke="#d4a017" strokeWidth="3" />
          {/* Glanzlicht */}
          <path d="M126 262C120 340 121 430 128 500" fill="none" stroke="#fff" strokeOpacity="0.09" strokeWidth="12" strokeLinecap="round" />
        </g>
        {/* Öffnung */}
        <ellipse cx="220" cy="248" rx="118" ry="29" fill="#3a3936" stroke="#5a5750" strokeWidth="2" />
        <ellipse cx="220" cy="250" rx="104" ry="22" fill="#1c1b19" />
        <ellipse cx="220" cy="254" rx="100" ry="19" fill="#d4a017" />
        <ellipse cx="190" cy="250" rx="40" ry="6" fill="#f2cc60" opacity="0.8" />
        <ellipse cx="220" cy="254" rx="100" ry="19" fill="none" stroke="#b87a16" strokeWidth="2" />
        {/* Etikett: folgt der Fasswölbung */}
        <BarrelLabel />
      </g>

      {/* KANISTER */}
      <g>
        <path d="M366 404h80a9 9 0 0 1 9 9v90a9 9 0 0 1-9 9h-80a9 9 0 0 1-9-9v-90a9 9 0 0 1 9-9z" fill="#efe9da" />
        <g clipPath="url(#canClip)">
          <rect x="357" y="452" width="98" height="64" fill="#d4a017" opacity="0.93" />
          <rect x="357" y="452" width="98" height="4" fill="#f2cc60" />
          <rect x="357" y="404" width="20" height="112" fill="#fff" opacity="0.38" />
        </g>
        <path d="M366 404h80a9 9 0 0 1 9 9v90a9 9 0 0 1-9 9h-80a9 9 0 0 1-9-9v-90a9 9 0 0 1 9-9z" fill="none" stroke="#a19d93" strokeWidth="2" />
        <path d="M366 404c0-18 6-26 20-26h36c10 0 14 6 14 14v12" fill="none" stroke="#a19d93" strokeWidth="2" />
        <rect x="374" y="388" width="28" height="16" rx="2" fill="#292929" />
        <rect x="428" y="420" width="8" height="74" fill="none" stroke="#a19d93" strokeWidth="1.5" />
        <Symbol x={375} y={426} s={0.42} />
      </g>

      {/* Tropfen & Wellen */}
      {drop(220, 64, 0.66, 0)}
      {drop(220, 64, 0.42, 1.8)}
      <g fill="none" stroke="#f2cc60" strokeWidth="1.5">
        <ellipse cx="220" cy="254" rx="46" ry="8" className="anim-ripple" />
        <ellipse cx="220" cy="254" rx="46" ry="8" className="anim-ripple" style={{ animationDelay: '1.8s' }} />
      </g>
      {/* Goldstaub */}
      <g fill="#f2cc60">
        <circle cx="86" cy="150" r="2.5" opacity="0.6" />
        <circle cx="352" cy="118" r="2" opacity="0.5" />
        <circle cx="402" cy="236" r="3" opacity="0.45" />
        <circle cx="62" cy="388" r="2" opacity="0.5" />
      </g>
    </svg>
  );
}

/** Dekoratives Wellen-/Ringmotiv für Abschnittshintergründe */
export function RingsArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 400" className={className} aria-hidden="true" fill="none" stroke="currentColor">
      {[190, 150, 110, 70, 30].map((r, i) => (
        <circle key={r} cx="200" cy="200" r={r} strokeWidth={1.2} strokeOpacity={0.5 - i * 0.07} />
      ))}
      <path d={DROP_PATH} transform="translate(176 160) scale(0.7) translate(-32 -3)" fill="currentColor" stroke="none" opacity="0.9" />
    </svg>
  );
}
