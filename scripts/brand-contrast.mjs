// Berechnet WCAG-2.2-Kontrastverhältnisse der Markenfarben (für brand/BRAND-GUIDELINES.md).
//   node scripts/brand-contrast.mjs          → Tabelle in der Konsole
//   node scripts/brand-contrast.mjs --json   → JSON
const COLORS = {
  'Primary Oil Gold': '#D4A017',
  'Deep Amber': '#B87A16',
  'Light Oil Gold': '#F2CC60',
  'Premium Black': '#191919',
  Anthracite: '#292929',
  'Warm Ivory': '#FAF7EF',
  'Pure White': '#FFFFFF',
  'Secondary Text': '#66635D',
  'Amber Ink (Text auf Hell)': '#8A5A09',
};

const lin = (v) => {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const lum = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
};
export const ratio = (a, b) => {
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};
const grade = (r) => (r >= 7 ? 'AAA' : r >= 4.5 ? 'AA' : r >= 3 ? 'AA (nur großer Text/UI)' : 'nicht bestanden');

const PAIRS = [
  ['Primary Oil Gold', 'Premium Black'],
  ['Primary Oil Gold', 'Anthracite'],
  ['Primary Oil Gold', 'Pure White'],
  ['Primary Oil Gold', 'Warm Ivory'],
  ['Light Oil Gold', 'Premium Black'],
  ['Light Oil Gold', 'Anthracite'],
  ['Deep Amber', 'Pure White'],
  ['Deep Amber', 'Warm Ivory'],
  ['Deep Amber', 'Premium Black'],
  ['Amber Ink (Text auf Hell)', 'Pure White'],
  ['Amber Ink (Text auf Hell)', 'Warm Ivory'],
  ['Premium Black', 'Warm Ivory'],
  ['Premium Black', 'Pure White'],
  ['Warm Ivory', 'Premium Black'],
  ['Warm Ivory', 'Anthracite'],
  ['Secondary Text', 'Warm Ivory'],
  ['Secondary Text', 'Pure White'],
];

const rows = PAIRS.map(([fg, bg]) => {
  const r = ratio(COLORS[fg], COLORS[bg]);
  return { vordergrund: fg, hintergrund: bg, verhaeltnis: Math.round(r * 100) / 100, stufe: grade(r) };
});

if (process.argv.includes('--json')) console.log(JSON.stringify(rows, null, 2));
else for (const r of rows) console.log(`${r.vordergrund.padEnd(28)} auf ${r.hintergrund.padEnd(16)} ${String(r.verhaeltnis).padStart(5)}:1  ${r.stufe}`);
