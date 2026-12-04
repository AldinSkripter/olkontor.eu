import type { ReactNode } from 'react';

/** Eigene, abhängigkeitsfreie SVG-Diagramme. Jedes Diagramm bringt eine Tabelle als Textalternative für Screenreader mit. */

export type Datum = { label: string; value: number };

const fmt = (n: number) => new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 }).format(n);

function niceMax(max: number): number {
  if (max <= 0) return 4;
  const pow = 10 ** Math.floor(Math.log10(max));
  const n = max / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * pow;
}

function A11yTable({ caption, data, unit }: { caption: string; data: Datum[]; unit?: string }) {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <thead>
        <tr>
          <th scope="col">Zeitraum / Kategorie</th>
          <th scope="col">Wert{unit ? ` (${unit})` : ''}</th>
        </tr>
      </thead>
      <tbody>
        {data.map((d) => (
          <tr key={d.label}>
            <th scope="row">{d.label}</th>
            <td>{fmt(d.value)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const W = 640;
const H = 240;
const PAD = { l: 40, r: 12, t: 12, b: 28 };

function Axes({ max, ticks = 4 }: { max: number; ticks?: number }) {
  const innerH = H - PAD.t - PAD.b;
  return (
    <g>
      {Array.from({ length: ticks + 1 }, (_, i) => {
        const v = (max / ticks) * i;
        const y = PAD.t + innerH - (v / max) * innerH;
        return (
          <g key={i}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y} y2={y} stroke="#e4ddcd" strokeWidth={1} />
            <text x={PAD.l - 8} y={y + 4} textAnchor="end" fontSize={11} fill="#66635d">
              {fmt(v)}
            </text>
          </g>
        );
      })}
    </g>
  );
}

export function BarChart({ data, title, unit, color = '#d4a017' }: { data: Datum[]; title: string; unit?: string; color?: string }) {
  const max = niceMax(Math.max(...data.map((d) => d.value), 0));
  const innerW = W - PAD.l - PAD.r;
  const innerH = H - PAD.t - PAD.b;
  const slot = innerW / data.length;
  const barW = Math.min(34, slot * 0.62);
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={title}>
        <Axes max={max} />
        {data.map((d, i) => {
          const h = (d.value / max) * innerH;
          const x = PAD.l + slot * i + (slot - barW) / 2;
          return (
            <g key={d.label}>
              <rect x={x} y={PAD.t + innerH - h} width={barW} height={Math.max(h, 0)} fill={color} rx={1}>
                <title>{`${d.label}: ${fmt(d.value)}${unit ? ' ' + unit : ''}`}</title>
              </rect>
              {d.value > 0 && data.length <= 13 && (
                <text x={x + barW / 2} y={PAD.t + innerH - h - 4} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#191919">
                  {fmt(d.value)}
                </text>
              )}
              <text x={x + barW / 2} y={H - 8} textAnchor="middle" fontSize={10.5} fill="#66635d">
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
      <A11yTable caption={title} data={data} unit={unit} />
    </figure>
  );
}

export function LineChart({ data, title, unit, color = '#191919' }: { data: Datum[]; title: string; unit?: string; color?: string }) {
  const max = niceMax(Math.max(...data.map((d) => d.value), 0));
  const innerW = W - PAD.l - PAD.r;
  const innerH = H - PAD.t - PAD.b;
  const step = data.length > 1 ? innerW / (data.length - 1) : 0;
  const pts = data.map((d, i) => [PAD.l + (data.length > 1 ? step * i : innerW / 2), PAD.t + innerH - (d.value / max) * innerH] as const);
  const path = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const area = pts.length > 1 ? `${path} L${pts[pts.length - 1][0].toFixed(1)} ${PAD.t + innerH} L${pts[0][0].toFixed(1)} ${PAD.t + innerH} Z` : '';
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={title}>
        <Axes max={max} />
        {area && <path d={area} fill="#f2cc60" opacity={0.35} />}
        <path d={path} fill="none" stroke={color} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        {pts.map(([x, y], i) => (
          <g key={data[i].label}>
            <circle cx={x} cy={y} r={4} fill="#d4a017" stroke={color} strokeWidth={2}>
              <title>{`${data[i].label}: ${fmt(data[i].value)}${unit ? ' ' + unit : ''}`}</title>
            </circle>
            <text x={x} y={H - 8} textAnchor="middle" fontSize={10.5} fill="#66635d">
              {data[i].label}
            </text>
          </g>
        ))}
      </svg>
      <A11yTable caption={title} data={data} unit={unit} />
    </figure>
  );
}

export const CHART_COLORS = ['#d4a017', '#191919', '#b87a16', '#2f5f8a', '#66635d', '#f2cc60', '#a19d93', '#8a5a09'];

/** Donut mit Legende (Kategorien werden mit Zahl und Anteil aufgelistet) */
export function DonutChart({ data, title, center }: { data: Datum[]; title: string; center?: ReactNode }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const R = 70;
  const C = 2 * Math.PI * R;
  const offsets = data.map((_, i) => data.slice(0, i).reduce((sum, d) => sum + (total ? (d.value / total) * C : 0), 0));
  return (
    <figure className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      <svg viewBox="0 0 200 200" className="h-44 w-44 shrink-0" role="img" aria-label={title}>
        <circle cx={100} cy={100} r={R} fill="none" stroke="#efe9da" strokeWidth={28} />
        {data.map((d, i) => {
          const len = total ? (d.value / total) * C : 0;
          return (
            <circle
              key={d.label}
              cx={100}
              cy={100}
              r={R}
              fill="none"
              stroke={CHART_COLORS[i % CHART_COLORS.length]}
              strokeWidth={28}
              strokeDasharray={`${len} ${C - len}`}
              strokeDashoffset={-offsets[i]}
              transform="rotate(-90 100 100)"
            >
              <title>{`${d.label}: ${d.value}`}</title>
            </circle>
          );
        })}
        <text x={100} y={98} textAnchor="middle" fontSize={26} fontWeight={800} fill="#191919">
          {total}
        </text>
        <text x={100} y={118} textAnchor="middle" fontSize={11} fill="#66635d">
          {center ?? 'gesamt'}
        </text>
      </svg>
      <ul className="w-full min-w-0 space-y-1.5 text-sm">
        {data.map((d, i) => (
          <li key={d.label} className="flex items-center justify-between gap-3">
            <span className="flex min-w-0 items-center gap-2">
              <span aria-hidden="true" className="h-3 w-3 shrink-0" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />
              <span className="truncate">{d.label}</span>
            </span>
            <span className="num-tabular font-bold">
              {d.value} <span className="font-normal text-ink-600">({total ? Math.round((d.value / total) * 100) : 0} %)</span>
            </span>
          </li>
        ))}
      </ul>
      <A11yTable caption={title} data={data} />
    </figure>
  );
}

/** Horizontaler gestapelter Statusbalken mit Legende */
export function StackedBar({ data, title }: { data: Datum[]; title: string }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <figure>
      <div role="img" aria-label={title} className="flex h-8 w-full overflow-hidden border border-ink-200">
        {data.map((d, i) =>
          d.value > 0 ? (
            <div key={d.label} title={`${d.label}: ${d.value}`} style={{ width: `${(d.value / total) * 100}%`, background: CHART_COLORS[i % CHART_COLORS.length] }} />
          ) : null,
        )}
      </div>
      <ul className="mt-3 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
        {data.map((d, i) => (
          <li key={d.label} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <span aria-hidden="true" className="h-3 w-3 shrink-0" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />
              {d.label}
            </span>
            <span className="num-tabular font-bold">{d.value}</span>
          </li>
        ))}
      </ul>
      <A11yTable caption={title} data={data} />
    </figure>
  );
}

/** true, wenn alle Werte 0 sind (für Empty States) */
export const isEmptyData = (data: Datum[]) => data.every((d) => d.value === 0);
