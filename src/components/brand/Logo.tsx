import { LOGO_RATIO } from './logo-ratios';

type Variant = 'horizontal' | 'primary' | 'vertical' | 'symbol' | 'wordmark';

const FILES: Record<Variant, { light: string; dark: string }> = {
  horizontal: { light: '/brand/logo-horizontal.svg', dark: '/brand/logo-horizontal-dark.svg' },
  primary: { light: '/brand/logo-primary.svg', dark: '/brand/logo-primary-dark.svg' },
  vertical: { light: '/brand/logo-vertical.svg', dark: '/brand/logo-vertical-dark.svg' },
  symbol: { light: '/brand/symbol.svg', dark: '/brand/symbol-dark.svg' },
  wordmark: { light: '/brand/wordmark.svg', dark: '/brand/wordmark-dark.svg' },
};

/**
 * Logo als <img> (SVG). `tone="dark"` = für dunklen Hintergrund (helle Schrift).
 * `src` kann ein im Admin hinterlegtes Logo überschreiben.
 */
export function Logo({
  variant = 'horizontal',
  tone = 'light',
  height = 40,
  src,
  className,
  priority,
  fluid,
}: {
  variant?: Variant;
  tone?: 'light' | 'dark';
  height?: number;
  src?: string;
  className?: string;
  priority?: boolean;
  /** Größe per CSS-Klasse steuern (z. B. responsive Höhen) statt per Inline-Stil */
  fluid?: boolean;
}) {
  const ratio = LOGO_RATIO[variant];
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src || FILES[variant][tone]}
      alt="Öl-Kontor"
      width={Math.round(height * ratio)}
      height={height}
      className={className}
      style={fluid ? undefined : { height, width: 'auto' }}
      decoding="async"
      fetchPriority={priority ? 'high' : undefined}
    />
  );
}
