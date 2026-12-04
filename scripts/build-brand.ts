/**
 * Erzeugt das komplette Branding-Paket (SVG, PNG, ICO, Open Graph, Social).
 * Ausführung: npm run brand
 * Text wird mit fontkit in Vektorpfade umgewandelt – die SVG-Dateien sind schriftunabhängig.
 */
import * as fontkit from 'fontkit';
import sharp from 'sharp';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { BRAND } from '../src/lib/brand';
import { CRESCENT_PATH, DISK_PATH, DOTS, HOLE_PATH, SYMBOL_BOX } from '../src/components/brand/geometry';

const OUT = 'public/brand';
mkdirSync(OUT, { recursive: true });

const head = fontkit.openSync('node_modules/@fontsource/hanken-grotesk/files/hanken-grotesk-latin-800-normal.woff') as fontkit.Font;
const body = fontkit.openSync('node_modules/@fontsource/hanken-grotesk/files/hanken-grotesk-latin-600-normal.woff') as fontkit.Font;

type Glyph = { d: string; minX: number; maxX: number; minY: number; maxY: number };
type Run = { d: string; width: number; minY: number; maxY: number; glyphs: Glyph[] };

function run(font: fontkit.Font, text: string, size: number, x: number, baseline: number, tracking = 0): Run {
  const scale = size / font.unitsPerEm;
  const layout = font.layout(text);
  let pen = 0;
  const parts: string[] = [];
  let minY = Infinity;
  let maxY = -Infinity;
  const glyphs: Glyph[] = [];
  layout.glyphs.forEach((g, i) => {
    const pos = layout.positions[i];
    const p = g.path.transform(scale, 0, 0, -scale, x + pen + pos.xOffset * scale, baseline - pos.yOffset * scale);
    parts.push(p.toSVG());
    if (g.path.commands.length) {
      minY = Math.min(minY, p.bbox.minY);
      maxY = Math.max(maxY, p.bbox.maxY);
      glyphs.push({ d: round(p.toSVG()), minX: p.bbox.minX, maxX: p.bbox.maxX, minY: p.bbox.minY, maxY: p.bbox.maxY });
    }
    pen += pos.xAdvance * scale + tracking * size;
  });
  return { d: parts.join(' '), width: pen - tracking * size, minY, maxY, glyphs };
}

const round = (d: string) => d.replace(/-?\d+\.\d+/g, (m) => String(Math.round(parseFloat(m) * 100) / 100));

type Theme = { text: string; hyphen: string; slogan: string; disk: string; crescent: string | null; dots: string; mono?: boolean };
const THEMES: Record<string, Theme> = {
  light: { text: BRAND.black, hyphen: BRAND.gold, slogan: BRAND.muted, disk: BRAND.gold, crescent: BRAND.amber, dots: BRAND.black },
  dark: { text: BRAND.ivory, hyphen: BRAND.gold, slogan: BRAND.lightGold, disk: BRAND.gold, crescent: BRAND.amber, dots: BRAND.lightGold },
  black: { text: '#000000', hyphen: '#000000', slogan: '#000000', disk: '#000000', crescent: null, dots: '#000000', mono: true },
  white: { text: '#FFFFFF', hyphen: '#FFFFFF', slogan: '#FFFFFF', disk: '#FFFFFF', crescent: null, dots: '#FFFFFF', mono: true },
};

let uid = 0;
/** Symbol an Position (tx, ty) mit Maßstab s */
function symbolInner(t: Theme, tx: number, ty: number, s: number) {
  const g = `translate(${(tx - SYMBOL_BOX.x * s).toFixed(3)} ${(ty - SYMBOL_BOX.y * s).toFixed(3)}) scale(${s})`;
  const dots = DOTS.map((d) => `<circle cx="${d.cx}" cy="${d.cy}" r="${d.r}" fill="${t.dots}"/>`).join('');
  if (t.mono || !t.crescent) {
    return `<g transform="${g}"><path fill="${t.disk}" fill-rule="evenodd" d="${DISK_PATH} ${HOLE_PATH}"/>${dots}</g>`;
  }
  const id = `c${++uid}`;
  return (
    `<g transform="${g}"><defs><clipPath id="${id}"><path d="${DISK_PATH}"/></clipPath></defs>` +
    `<path fill="${t.disk}" fill-rule="evenodd" d="${DISK_PATH} ${HOLE_PATH}"/>` +
    `<path clip-path="url(#${id})" fill="${t.crescent}" d="${CRESCENT_PATH}"/>${dots}</g>`
  );
}

/** Wortmarke „ÖL-KONTOR“ in Versalien, mit goldenem Bindestrich */
function wordmark(size: number, x: number, baseline: number) {
  const tr = 0.07;
  const oel = run(head, 'ÖL', size, x, baseline, tr);
  const barW = size * 0.36;
  const gap = size * 0.1;
  const hx = x + oel.width + gap;
  const capH = head.capHeight * (size / head.unitsPerEm);
  const barH = size * 0.13;
  const hy = baseline - capH / 2 - barH / 2;
  const kon = run(head, 'KONTOR', size, hx + barW + gap, baseline, tr);
  return {
    oel: round(oel.d),
    kontor: round(kon.d),
    bar: { x: hx, y: hy, w: barW, h: barH },
    width: hx + barW + gap + kon.width - x,
    capHeight: capH,
    top: Math.min(oel.minY, kon.minY),
    glyphs: [...oel.glyphs, ...kon.glyphs],
  };
}

function wordmarkInner(t: Theme, size: number, x: number, baseline: number) {
  const w = wordmark(size, x, baseline);
  return {
    w,
    svg:
      `<path fill="${t.text}" d="${w.oel}"/>` +
      `<rect x="${w.bar.x.toFixed(2)}" y="${w.bar.y.toFixed(2)}" width="${w.bar.w.toFixed(2)}" height="${w.bar.h.toFixed(2)}" fill="${t.hyphen}"/>` +
      `<path fill="${t.text}" d="${w.kontor}"/>`,
  };
}

const SLOGAN_CAPS = 'WERT AUS JEDEM TROPFEN';
function sloganInner(t: Theme, size: number, x: number, baseline: number, tracking = 0.2, center = false, cx = 0) {
  const probe = run(body, SLOGAN_CAPS, size, 0, 0, tracking);
  const sx = center ? cx - probe.width / 2 : x;
  const r = run(body, SLOGAN_CAPS, size, sx, baseline, tracking);
  return { svg: `<path fill="${t.slogan}" d="${round(r.d)}"/>`, width: r.width };
}

const svgDoc = (w: number, h: number, inner: string, bg?: string, title = 'Öl-Kontor') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${title}">` +
  `<title>${title}</title>${bg ? `<rect width="${w}" height="${h}" fill="${bg}"/>` : ''}${inner}</svg>`;

const SH = SYMBOL_BOX.h;
const SW = SYMBOL_BOX.w;

function symbolDoc(t: Theme, pad = 0, bg?: string) {
  return svgDoc(SW + pad * 2, SH + pad * 2, symbolInner(t, pad, pad, 1), bg, 'Öl-Kontor Symbol');
}

function wordmarkDoc(t: Theme) {
  const size = 40;
  const probe = wordmark(size, 0, 0);
  const base = -probe.top + 1;
  const { w, svg } = wordmarkInner(t, size, 0, base);
  return svgDoc(Math.ceil(w.width), Math.ceil(base + 1), svg, undefined, 'Öl-Kontor');
}

/** Horizontal: Symbol + Wortmarke (+ Slogan) */
function horizontalDoc(t: Theme, withSlogan: boolean, bg?: string, pad = 0) {
  const size = 31;
  const gap = 17;
  const x0 = SW + gap;
  const probe = wordmark(size, 0, 0);
  const capH = probe.capHeight;
  const sloganSize = 8.6;
  const sloganGap = 11;
  let base: number;
  if (withSlogan) {
    const stackH = -probe.top + sloganGap + sloganSize * 0.72;
    base = (SH - stackH) / 2 - probe.top;
  } else {
    base = SH * 0.6 + capH / 2 - 2;
  }
  const { w, svg } = wordmarkInner(t, size, x0, base);
  let inner = symbolInner(t, 0, 0, 1) + svg;
  let width = x0 + w.width;
  if (withSlogan) {
    const sl = sloganInner(t, sloganSize, x0 + 0.5, base + sloganGap, 0.2);
    inner += sl.svg;
    width = Math.max(width, x0 + sl.width);
  }
  const W = Math.ceil(width);
  return svgDoc(W + pad * 2, SH + pad * 2, `<g transform="translate(${pad} ${pad})">${inner}</g>`, bg);
}

function verticalDoc(t: Theme, bg?: string, pad = 0) {
  const size = 30;
  const probe = wordmark(size, 0, 0);
  const sl = sloganInner(t, 8.4, 0, 0, 0.22);
  const W = Math.ceil(Math.max(probe.width, sl.width, SW)) + 6;
  const cx = W / 2;
  const sym = 1.25;
  let inner = symbolInner(t, cx - (SW * sym) / 2, 0, sym);
  const base = SH * sym + 18 + probe.capHeight;
  inner += wordmarkInner(t, size, cx - probe.width / 2, base).svg;
  const ruleY = base + 12;
  inner += `<rect x="${(cx - 14).toFixed(1)}" y="${ruleY}" width="28" height="1.4" fill="${t.hyphen}"/>`;
  const slBase = ruleY + 16;
  inner += sloganInner(t, 8.4, 0, slBase, 0.22, true, cx).svg;
  const H = Math.ceil(slBase + 3);
  return svgDoc(W + pad * 2, H + pad * 2, `<g transform="translate(${pad} ${pad})">${inner}</g>`, bg);
}

function faviconSvg() {
  // Symbol auf anthrazitfarbenem Quadrat – auch bei 16 px als „Ö“ erkennbar
  const s = 0.88;
  const w = SW * s;
  const h = SH * s;
  return svgDoc(64, 64, `<rect width="64" height="64" rx="12" fill="${BRAND.black}"/>` + symbolInner(THEMES.dark, (64 - w) / 2, (64 - h) / 2, s), undefined, 'Öl-Kontor');
}

const files: Record<string, string> = {
  'symbol.svg': symbolDoc(THEMES.light),
  'symbol-dark.svg': symbolDoc(THEMES.dark),
  'symbol-mono-black.svg': symbolDoc(THEMES.black),
  'symbol-mono-white.svg': symbolDoc(THEMES.white),
  'wordmark.svg': wordmarkDoc(THEMES.light),
  'wordmark-dark.svg': wordmarkDoc(THEMES.dark),
  'logo-primary.svg': horizontalDoc(THEMES.light, true),
  'logo-primary-dark.svg': horizontalDoc(THEMES.dark, true),
  'logo-horizontal.svg': horizontalDoc(THEMES.light, false),
  'logo-horizontal-dark.svg': horizontalDoc(THEMES.dark, false),
  'logo-vertical.svg': verticalDoc(THEMES.light),
  'logo-vertical-dark.svg': verticalDoc(THEMES.dark),
  'logo-mono-black.svg': horizontalDoc(THEMES.black, false),
  'logo-mono-white.svg': horizontalDoc(THEMES.white, false),
  'logo-vertical-mono-black.svg': verticalDoc(THEMES.black),
  'logo-vertical-mono-white.svg': verticalDoc(THEMES.white),
  'favicon.svg': faviconSvg(),
};
for (const [name, svg] of Object.entries(files)) writeFileSync(path.join(OUT, name), svg);

// Seitenverhältnisse für die Logo-Komponente (verhindert Layoutsprünge)
{
  const ratio = (svg: string) => {
    const m = /viewBox="0 0 ([0-9.]+) ([0-9.]+)"/.exec(svg)!;
    return Math.round((Number(m[1]) / Number(m[2])) * 1000) / 1000;
  };
  writeFileSync(
    'src/components/brand/logo-ratios.ts',
    `// AUTOMATISCH ERZEUGT von scripts/build-brand.ts – nicht manuell bearbeiten.\n` +
      `export const LOGO_RATIO = ${JSON.stringify({
        horizontal: ratio(files['logo-horizontal.svg']),
        primary: ratio(files['logo-primary.svg']),
        vertical: ratio(files['logo-vertical.svg']),
        symbol: ratio(files['symbol.svg']),
        wordmark: ratio(files['wordmark.svg']),
      })} as const;\n`,
  );
}

// Wortmarken-Pfade für Illustrationen (z. B. Beschriftung auf dem Fass)
{
  const size = 40;
  const probe = wordmark(size, 0, 0);
  const base = -probe.top + 1;
  const w = wordmark(size, 0, base);
  writeFileSync(
    'src/components/brand/wordmark-paths.ts',
    `// AUTOMATISCH ERZEUGT von scripts/build-brand.ts – nicht manuell bearbeiten.
` +
      `export const WORDMARK_PATHS = ${JSON.stringify({ width: Math.ceil(w.width), height: Math.ceil(base + 1), oel: w.oel, kontor: w.kontor, bar: w.bar, glyphs: w.glyphs })} as const;
`,
  );
}

// ───── Raster-Ausgaben ─────
async function png(svg: string, file: string, width: number) {
  await sharp(Buffer.from(svg), { density: 384 }).resize({ width }).png({ compressionLevel: 9 }).toFile(path.join(OUT, file));
}

function icoFromPngs(pngs: { size: number; data: Buffer }[]) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngs.length, 4);
  let offset = 6 + pngs.length * 16;
  const entries = pngs.map(({ size, data }) => {
    const e = Buffer.alloc(16);
    e.writeUInt8(size >= 256 ? 0 : size, 0);
    e.writeUInt8(size >= 256 ? 0 : size, 1);
    e.writeUInt16LE(1, 4);
    e.writeUInt16LE(32, 6);
    e.writeUInt32LE(data.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += data.length;
    return e;
  });
  return Buffer.concat([header, ...entries, ...pngs.map((p) => p.data)]);
}

async function main() {
  await png(files['logo-primary.svg'], 'logo-primary.png', 1800);
  await png(files['logo-primary-dark.svg'], 'logo-primary-dark.png', 1800);
  await png(files['logo-horizontal.svg'], 'logo-horizontal.png', 1800);
  await png(files['logo-horizontal-dark.svg'], 'logo-horizontal-dark.png', 1800);
  await png(files['logo-vertical.svg'], 'logo-vertical.png', 1200);
  await png(files['logo-vertical-dark.svg'], 'logo-vertical-dark.png', 1200);
  await png(files['symbol.svg'], 'symbol.png', 1024);
  await png(files['wordmark.svg'], 'wordmark.png', 1800);
  await png(files['logo-mono-black.svg'], 'logo-mono-black.png', 1800);
  await png(files['logo-mono-white.svg'], 'logo-mono-white.png', 1800);
  await png(horizontalDoc(THEMES.light, false), 'logo-email.png', 520);
  await png(horizontalDoc(THEMES.dark, false), 'logo-email-dark.png', 520);

  const fav = files['favicon.svg'];
  const favPngs = await Promise.all(
    [16, 32, 48].map(async (size) => ({ size, data: await sharp(Buffer.from(fav), { density: 384 }).resize(size, size).png().toBuffer() })),
  );
  writeFileSync(path.join(OUT, 'favicon.ico'), icoFromPngs(favPngs));
  writeFileSync('src/app/favicon.ico', icoFromPngs(favPngs));
  await png(fav, 'favicon-32.png', 32);

  const appIcon = (pad: number) => {
    const total = 100;
    const s = (total - pad * 2) / SH;
    const w = SW * s;
    return svgDoc(total, total, symbolInner(THEMES.dark, (total - w) / 2, pad, s), BRAND.black);
  };
  await png(appIcon(17), 'apple-touch-icon.png', 180);
  await png(appIcon(17), 'android-chrome-192.png', 192);
  await png(appIcon(17), 'android-chrome-512.png', 512);
  await png(appIcon(26), 'maskable-512.png', 512);
  await png(appIcon(15), 'social-profile.png', 1024);

  // Open Graph 1200×630: Primärlogo zentriert auf Anthrazit mit Goldbalken
  const W = 1200;
  const H = 630;
  const prim = horizontalDoc(THEMES.dark, true);
  const vb = /viewBox="0 0 ([0-9.]+) ([0-9.]+)"/.exec(prim)!;
  const logoW = 860;
  const scale = logoW / Number(vb[1]);
  const logoH = Number(vb[2]) * scale;
  const inner = prim.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '').replace(/<title>.*?<\/title>/, '');
  const og =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">` +
    `<rect width="${W}" height="${H}" fill="${BRAND.black}"/><rect y="${H - 14}" width="${W}" height="14" fill="${BRAND.gold}"/>` +
    `<g transform="translate(${(W - logoW) / 2} ${(H - 14 - logoH) / 2}) scale(${scale})">${inner}</g></svg>`;
  writeFileSync(path.join(OUT, 'og-image.svg'), og);
  await png(og, 'og-image.png', 1200);
  console.log('Branding-Paket erzeugt in', OUT);
}

main();
