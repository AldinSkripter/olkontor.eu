import { DISK_PATH, DOTS, HOLE_PATH } from '@/components/brand/geometry';
import { WORDMARK_PATHS as WM } from '@/components/brand/wordmark-paths';

/**
 * Großes Markenelement: Wortmarke als Kontur über dem Öl-Kontor-Symbol (Pfade aus dem Branding-Paket).
 * Dekorativ – der sichtbare Name steht in der H1.
 */
export function BrandWordmarkArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 250 112" className={className} aria-hidden="true">
      <g transform="translate(103.4 0) scale(0.9) translate(-8 -4.7)">
        <path d={`${DISK_PATH} ${HOLE_PATH}`} fill="#d4a017" fillRule="evenodd" />
        {DOTS.map((d) => (
          <circle key={d.cx} cx={d.cx} cy={d.cy} r={d.r} fill="#f2cc60" />
        ))}
      </g>
      <g transform="translate(0 72)">
        <g fill="none" stroke="#f2cc60" strokeWidth="0.7" strokeOpacity="0.8">
          <path d={WM.oel} />
          <path d={WM.kontor} />
        </g>
        <rect x={WM.bar.x} y={WM.bar.y} width={WM.bar.w} height={WM.bar.h} fill="#d4a017" />
      </g>
    </svg>
  );
}
