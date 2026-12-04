import type { ReactNode } from 'react';
import { DROP_PATH } from '@/components/brand/geometry';

/**
 * Illustrationsbibliothek (eigene Vektorzeichnungen, kein Stock-Material).
 * Einheitlicher Stil: flache Formen, Anthrazit-Töne, Öl-Gold als einziger Akzent, 2-px-Linien, Bodenschatten, Ringe.
 * Alle Motive: viewBox 0 0 520 560, nutzbar auf dunklem Grund.
 */

const C = { ink: '#191919', a: '#2c2b28', b: '#3a3936', c: '#4a4843', d: '#5a5750', gold: '#d4a017', lg: '#f2cc60', amber: '#b87a16', ivory: '#f3eedf', white: '#faf7ef', mute: '#a19d93' };

function Frame({ label, children, rings = true, shadow = true }: { label: string; children: ReactNode; rings?: boolean; shadow?: boolean }) {
  return (
    <svg viewBox="0 0 520 560" role="img" aria-label={label} className="h-auto w-full">
      {rings && (
        <g fill="none" stroke={C.lg}>
          <circle cx="260" cy="290" r="236" strokeOpacity="0.13" />
          <circle cx="260" cy="290" r="176" strokeOpacity="0.1" />
          <circle cx="260" cy="290" r="116" strokeOpacity="0.08" />
        </g>
      )}
      {shadow && <ellipse cx="260" cy="524" rx="215" ry="13" fill="#000" opacity="0.35" />}
      {children}
    </svg>
  );
}

const Drop = ({ x, y, s, delay = 0, anim = true, fill = C.gold }: { x: number; y: number; s: number; delay?: number; anim?: boolean; fill?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s}) translate(-32 -3)`}>
    <path d={DROP_PATH} fill={fill} className={anim ? 'anim-drip' : undefined} style={delay ? { animationDelay: `${delay}s` } : undefined} />
  </g>
);

/** Ankauf: Waage – Öltropfen gegen Wert */
export function ScaleArt() {
  return (
    <Frame label="Illustration: Waage mit Öltropfen auf der einen und Münzen auf der anderen Seite">
      {/* Fuß + Säule */}
      <path d="M170 520h180l-18-34H188z" fill={C.b} stroke={C.c} strokeWidth="2" />
      <rect x="246" y="168" width="28" height="320" rx="3" fill={C.a} stroke={C.c} strokeWidth="2" />
      <rect x="246" y="300" width="28" height="6" fill={C.gold} />
      <circle cx="260" cy="156" r="22" fill={C.b} stroke={C.gold} strokeWidth="4" />
      <circle cx="260" cy="156" r="7" fill={C.gold} />
      {/* Balken (leicht geneigt) */}
      <g transform="rotate(-4 260 156)">
        <rect x="70" y="148" width="380" height="16" rx="8" fill={C.b} stroke={C.c} strokeWidth="2" />
        <circle cx="86" cy="156" r="7" fill={C.gold} />
        <circle cx="434" cy="156" r="7" fill={C.gold} />
        {/* linke Schale: Tropfen */}
        <g>
          <path d="M86 163L40 330M86 163L132 330" stroke={C.mute} strokeWidth="2" fill="none" />
          <path d="M28 330h116c0 26-26 40-58 40s-58-14-58-40z" fill={C.a} stroke={C.c} strokeWidth="2" />
          <path d="M28 330h116" stroke={C.gold} strokeWidth="4" />
          <g transform="translate(86 268) scale(1.5) translate(-32 -3)">
            <path d={DROP_PATH} fill={C.gold} />
            <path d="M18 52a14 14 0 0 0 12 13" fill="none" stroke={C.lg} strokeWidth="3" strokeLinecap="round" />
          </g>
        </g>
        {/* rechte Schale: Münzen */}
        <g>
          <path d="M434 163L388 346M434 163L480 346" stroke={C.mute} strokeWidth="2" fill="none" />
          <path d="M376 346h116c0 26-26 40-58 40s-58-14-58-40z" fill={C.a} stroke={C.c} strokeWidth="2" />
          <path d="M376 346h116" stroke={C.gold} strokeWidth="4" />
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <ellipse cx="434" cy={336 - i * 11} rx="30" ry="9" fill={C.gold} stroke={C.amber} strokeWidth="2" />
              <rect x="404" y={336 - i * 11} width="60" height="11" fill={C.gold} />
              <ellipse cx="434" cy={347 - i * 11} rx="30" ry="9" fill={C.amber} />
              <ellipse cx="434" cy={336 - i * 11} rx="30" ry="9" fill={C.lg} stroke={C.amber} strokeWidth="2" />
            </g>
          ))}
        </g>
      </g>
    </Frame>
  );
}

/** Frittieröl: Fritteuse mit Korb und Öl */
export function FryerArt() {
  return (
    <Frame label="Illustration: Fritteuse mit Frittierkorb, Öl und fallenden Tropfen">
      {/* Korb über dem Becken */}
      <g>
        <path d="M150 168h130l-14 78H164z" fill="none" stroke={C.mute} strokeWidth="3" />
        {[176, 192, 208, 224, 240, 256].map((x) => (
          <path key={x} d={`M${x} 170l${(x - 215) * 0.06} 76`} stroke={C.mute} strokeWidth="1.5" />
        ))}
        {[190, 210, 230].map((y) => (
          <path key={y} d={`M${156 + (y - 168) * 0.17} ${y}h${118 - (y - 168) * 0.34}`} stroke={C.mute} strokeWidth="1.5" />
        ))}
        <path d="M280 174l130-52" stroke={C.mute} strokeWidth="8" strokeLinecap="round" />
        <path d="M408 120l36-14" stroke={C.ink} strokeWidth="16" strokeLinecap="round" />
      </g>
      {/* Gehäuse */}
      <rect x="110" y="256" width="300" height="250" rx="10" fill={C.b} stroke={C.c} strokeWidth="2" />
      <rect x="110" y="256" width="300" height="34" rx="10" fill={C.a} />
      <ellipse cx="260" cy="262" rx="132" ry="20" fill={C.ink} stroke={C.d} strokeWidth="2" />
      <ellipse cx="260" cy="266" rx="116" ry="15" fill={C.gold} />
      <ellipse cx="226" cy="262" rx="40" ry="5" fill={C.lg} opacity="0.8" />
      {/* Bedienfeld */}
      <rect x="140" y="326" width="240" height="64" rx="4" fill={C.a} stroke={C.c} strokeWidth="2" />
      {[178, 260, 342].map((x) => (
        <g key={x}>
          <circle cx={x} cy="358" r="17" fill={C.ink} stroke={C.gold} strokeWidth="3" />
          <path d={`M${x} 358l7-9`} stroke={C.gold} strokeWidth="3" strokeLinecap="round" />
        </g>
      ))}
      <rect x="140" y="412" width="240" height="80" rx="4" fill="none" stroke={C.c} strokeWidth="2" />
      <rect x="236" y="428" width="48" height="10" rx="5" fill={C.c} />
      {/* Dampf + Tropfen */}
      <g fill="none" stroke={C.lg} strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round">
        <path d="M200 132c-12-16 12-26 0-44M236 126c-12-16 12-26 0-44" />
      </g>
      <Drop x={215} y={268} s={0.34} anim delay={0.4} />
    </Frame>
  );
}

/** Behälter: Fass, Kanister und Eimer */
export function ContainersArt() {
  return (
    <Frame label="Illustration: verschiedene Sammelbehälter – Fass, Kanister und Eimer mit Deckel">
      {/* Fass links */}
      <g>
        <path d="M54 330C48 392 48 452 54 506Q130 526 206 506C212 452 212 392 206 330Z" fill={C.a} stroke={C.c} strokeWidth="2" />
        <ellipse cx="130" cy="330" rx="76" ry="19" fill={C.b} stroke={C.d} strokeWidth="2" />
        <ellipse cx="130" cy="332" rx="62" ry="14" fill={C.ink} />
        <ellipse cx="130" cy="334" rx="58" ry="11" fill={C.gold} />
        <path d="M52 380Q130 400 208 380M51 450Q130 472 209 450" fill="none" stroke={C.c} strokeWidth="7" />
        <path d="M52 415Q130 436 208 415" fill="none" stroke={C.gold} strokeWidth="2.5" />
      </g>
      {/* Kanister Mitte (hoch) */}
      <g>
        <path d="M236 270h110a10 10 0 0 1 10 10v226a10 10 0 0 1-10 10H236a10 10 0 0 1-10-10V280a10 10 0 0 1 10-10z" fill={C.ivory} />
        <clipPath id="ca-c"><path d="M236 270h110a10 10 0 0 1 10 10v226a10 10 0 0 1-10 10H236a10 10 0 0 1-10-10V280a10 10 0 0 1 10-10z" /></clipPath>
        <g clipPath="url(#ca-c)">
          <rect x="226" y="380" width="130" height="146" fill={C.gold} opacity="0.92" />
          <rect x="226" y="380" width="130" height="4" fill={C.lg} />
          <rect x="226" y="270" width="26" height="256" fill="#fff" opacity="0.35" />
        </g>
        <path d="M236 270h110a10 10 0 0 1 10 10v226a10 10 0 0 1-10 10H236a10 10 0 0 1-10-10V280a10 10 0 0 1 10-10z" fill="none" stroke={C.mute} strokeWidth="2" />
        <path d="M244 270c0-22 8-32 26-32h40c12 0 18 8 18 18v14" fill="none" stroke={C.mute} strokeWidth="2" />
        <rect x="256" y="248" width="30" height="22" rx="2" fill={C.a} />
        <rect x="318" y="300" width="9" height="180" fill="none" stroke={C.mute} strokeWidth="1.5" />
        {[330, 370, 410, 450].map((y) => (
          <path key={y} d={`M318 ${y}h9`} stroke={C.mute} strokeWidth="1.5" />
        ))}
      </g>
      {/* Eimer rechts */}
      <g>
        <path d="M388 396h112l-12 110a8 8 0 0 1-8 7h-72a8 8 0 0 1-8-7z" fill={C.b} stroke={C.c} strokeWidth="2" />
        <rect x="382" y="380" width="124" height="22" rx="4" fill={C.a} stroke={C.d} strokeWidth="2" />
        <path d="M392 380c4-30 104-30 108 0" fill="none" stroke={C.mute} strokeWidth="3" />
        <rect x="404" y="436" width="80" height="38" rx="2" fill={C.ivory} />
        <circle cx="428" cy="455" r="9" fill={C.gold} />
        <rect x="444" y="446" width="32" height="5" fill={C.ink} />
        <rect x="444" y="458" width="22" height="4" fill={C.mute} />
      </g>
      <Drop x={130} y={96} s={0.5} anim />
    </Frame>
  );
}

/** Restaurant: Küchenpass mit Abzugshaube, Pfanne und Cloche */
export function KitchenArt() {
  return (
    <Frame label="Illustration: Restaurantküche mit Abzugshaube, Pfanne auf dem Herd und Servierglocke">
      {/* Haube */}
      <path d="M96 70h328l36 120H60z" fill={C.b} stroke={C.c} strokeWidth="2" />
      <path d="M116 96h288M104 132h312M90 168h340" stroke={C.a} strokeWidth="6" />
      <rect x="60" y="190" width="400" height="16" fill={C.a} stroke={C.c} strokeWidth="2" />
      <rect x="236" y="22" width="48" height="48" fill={C.a} stroke={C.c} strokeWidth="2" />
      {/* Herd */}
      <rect x="70" y="340" width="380" height="166" rx="6" fill={C.b} stroke={C.c} strokeWidth="2" />
      <rect x="70" y="340" width="380" height="22" fill={C.a} />
      {[130, 260, 390].map((x) => (
        <g key={x}>
          <circle cx={x} cy="402" r="20" fill={C.ink} stroke={C.gold} strokeWidth="3" />
          <path d={`M${x} 402l8-10`} stroke={C.gold} strokeWidth="3" strokeLinecap="round" />
        </g>
      ))}
      <rect x="100" y="440" width="320" height="52" rx="4" fill="none" stroke={C.c} strokeWidth="2" />
      {/* Pfanne */}
      <g>
        <ellipse cx="150" cy="322" rx="76" ry="16" fill={C.ink} stroke={C.d} strokeWidth="2" />
        <path d="M74 322l8 20h136l8-20" fill={C.a} stroke={C.d} strokeWidth="2" />
        <ellipse cx="150" cy="324" rx="64" ry="11" fill={C.gold} />
        <ellipse cx="134" cy="321" rx="22" ry="4" fill={C.lg} />
        <path d="M222 322l86-12" stroke={C.ink} strokeWidth="14" strokeLinecap="round" />
      </g>
      {/* Cloche */}
      <g>
        <ellipse cx="380" cy="332" rx="90" ry="9" fill={C.mute} />
        <path d="M300 332c0-60 36-92 80-92s80 32 80 92z" fill={C.ivory} stroke={C.mute} strokeWidth="2" />
        <circle cx="380" cy="234" r="9" fill={C.gold} />
        <path d="M326 316c4-34 22-52 44-60" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.7" />
      </g>
      <g fill="none" stroke={C.lg} strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round">
        <path d="M130 292c-10-14 10-22 0-38M166 288c-10-14 10-22 0-38" />
      </g>
    </Frame>
  );
}

/** Hotel: Fassade mit Eingang und erleuchteten Fenstern */
export function HotelArt() {
  const rows = [112, 172, 232, 292, 352];
  const cols = [96, 168, 240, 312, 384];
  const lit = new Set(['1-0', '3-1', '0-3', '2-4', '4-2', '1-3', '3-4']);
  return (
    <Frame label="Illustration: Hotelfassade mit beleuchteten Fenstern und überdachtem Eingang">
      <rect x="64" y="72" width="392" height="434" fill={C.b} stroke={C.c} strokeWidth="2" />
      <rect x="64" y="72" width="392" height="22" fill={C.a} />
      <rect x="200" y="44" width="120" height="28" fill={C.a} stroke={C.c} strokeWidth="2" />
      <rect x="214" y="54" width="92" height="8" fill={C.gold} />
      {rows.map((y, r) =>
        cols.map((x, c) => (
          <g key={`${r}-${c}`}>
            <rect x={x} y={y} width="40" height="46" rx="2" fill={lit.has(`${r}-${c}`) ? C.gold : C.ink} stroke={C.c} strokeWidth="2" />
            <path d={`M${x + 20} ${y}v46M${x} ${y + 23}h40`} stroke={lit.has(`${r}-${c}`) ? C.amber : C.c} strokeWidth="1.5" />
          </g>
        )),
      )}
      {/* Eingang */}
      <rect x="216" y="430" width="88" height="76" fill={C.ink} stroke={C.d} strokeWidth="2" />
      <path d="M260 430v76M216 468h88" stroke={C.c} strokeWidth="2" />
      <path d="M192 430h136l14-30H178z" fill={C.gold} />
      <path d="M200 430l-8 20M320 430l8 20M260 430v10" stroke={C.amber} strokeWidth="2" />
      <rect x="64" y="506" width="392" height="10" fill={C.a} />
    </Frame>
  );
}

/** Imbiss: Verkaufsstand mit Markise */
export function SnackArt() {
  return (
    <Frame label="Illustration: Imbissstand mit gestreifter Markise, Theke und Speisetafel">
      {/* Markise */}
      <path d="M70 140h380l24 86H46z" fill={C.ivory} />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <path key={i} d={`M${70 + i * 47.5} 140h23.75l${-3.4} 86h-23.7z`} fill={i % 2 ? C.gold : C.ink} transform={`translate(${i % 2 ? 0 : 0} 0)`} opacity={i % 2 ? 1 : 0.92} />
      ))}
      <path d="M46 226q23.7 26 47.4 0t47.4 0 47.4 0 47.4 0 47.4 0 47.4 0 47.4 0 47.4 0" fill={C.a} stroke={C.c} strokeWidth="2" />
      <rect x="82" y="120" width="12" height="400" fill={C.a} />
      <rect x="426" y="120" width="12" height="400" fill={C.a} />
      <rect x="82" y="120" width="356" height="22" fill={C.b} />
      {/* Rückwand + Tafel */}
      <rect x="94" y="252" width="332" height="170" fill={C.b} />
      <rect x="116" y="270" width="150" height="104" rx="2" fill={C.ink} stroke={C.d} strokeWidth="3" />
      {[292, 312, 332, 352].map((y, i) => (
        <g key={y}>
          <rect x="130" y={y} width={78 - i * 8} height="5" fill={C.ivory} opacity="0.85" />
          <rect x="228" y={y} width="22" height="5" fill={C.gold} />
        </g>
      ))}
      {/* Fritteuse-Symbol */}
      <g transform="translate(322 282)">
        <rect x="0" y="40" width="80" height="54" rx="4" fill={C.a} stroke={C.c} strokeWidth="2" />
        <ellipse cx="40" cy="42" rx="34" ry="8" fill={C.gold} />
        <path d="M14 24h40l-4 18H18z" fill="none" stroke={C.mute} strokeWidth="2" />
        <path d="M54 28l26-12" stroke={C.mute} strokeWidth="4" strokeLinecap="round" />
      </g>
      {/* Theke */}
      <rect x="70" y="422" width="380" height="84" rx="4" fill={C.a} stroke={C.c} strokeWidth="2" />
      <rect x="62" y="414" width="396" height="16" rx="3" fill={C.ivory} />
      <rect x="82" y="448" width="356" height="46" fill="none" stroke={C.c} strokeWidth="2" />
      <Drop x={260} y={452} s={0.5} anim={false} />
    </Frame>
  );
}

/** Großküche: Kippbratpfannen und Kessel unter großer Haube */
export function BigKitchenArt() {
  return (
    <Frame label="Illustration: Großküche mit drei großen Kochkesseln unter einer Abzugshaube">
      <path d="M40 60h440l24 96H16z" fill={C.b} stroke={C.c} strokeWidth="2" />
      <path d="M70 92h380M56 124h408" stroke={C.a} strokeWidth="6" />
      <rect x="16" y="156" width="488" height="14" fill={C.a} stroke={C.c} strokeWidth="2" />
      {[0, 1, 2].map((i) => {
        const x = 44 + i * 152;
        return (
          <g key={i}>
            <rect x={x} y="330" width="136" height="176" rx="6" fill={C.b} stroke={C.c} strokeWidth="2" />
            <ellipse cx={x + 68} cy="262" rx="64" ry="14" fill={C.ink} stroke={C.d} strokeWidth="2" />
            <path d={`M${x + 4} 262v62q64 24 128 0v-62`} fill={C.a} stroke={C.d} strokeWidth="2" />
            <ellipse cx={x + 68} cy="264" rx="56" ry="10" fill={i === 1 ? C.gold : C.c} />
            <path d={`M${x - 6} 280h12M${x + 130} 280h12`} stroke={C.mute} strokeWidth="6" strokeLinecap="round" />
            <rect x={x + 18} y="346" width="100" height="30" rx="3" fill={C.a} stroke={C.c} strokeWidth="2" />
            <circle cx={x + 40} cy="361" r="8" fill={C.ink} stroke={C.gold} strokeWidth="2" />
            <circle cx={x + 96} cy="361" r="8" fill={C.ink} stroke={C.gold} strokeWidth="2" />
            <rect x={x + 18} y="400" width="100" height="84" rx="3" fill="none" stroke={C.c} strokeWidth="2" />
          </g>
        );
      })}
    </Frame>
  );
}

/** Einsatzgebiet: Höhenlinien mit Standortmarkern (bewusst abstrakt – keine Landkarte) */
export function RegionArt({ pins = 3 }: { pins?: number }) {
  const spots: [number, number][] = [[270, 250], [190, 330], [340, 340], [230, 180], [320, 200]];
  return (
    <Frame label="Abstrakte Darstellung des Einsatzgebiets mit Standortmarkern" rings={false} shadow={false}>
      <g fill="none" stroke={C.lg}>
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <path
            key={i}
            d={`M${70 + i * 18} ${300 - i * 6}C${80 + i * 14} ${120 + i * 22} ${230 - i * 8} ${70 + i * 16} ${330 + i * 6} ${110 + i * 18}S${470 - i * 18} ${300} ${420 - i * 12} ${400 - i * 10}S${200 + i * 10} ${500 - i * 14} ${120 + i * 12} ${430 - i * 10}S${64 + i * 18} ${340 - i * 6} ${70 + i * 18} ${300 - i * 6}Z`}
            strokeWidth="1.5"
            strokeOpacity={0.12 + i * 0.05}
          />
        ))}
      </g>
      {spots.slice(0, pins).map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <circle r="20" fill={C.gold} opacity="0.18" className="anim-ripple" style={{ animationDelay: `${i * 0.9}s` }} />
          <path d="M0 8c-9-9-14-16-14-23a14 14 0 0 1 28 0c0 7-5 14-14 23z" fill={C.gold} transform="translate(0 -4)" />
          <circle cy="-19" r="5" fill={C.ink} />
        </g>
      ))}
    </Frame>
  );
}
