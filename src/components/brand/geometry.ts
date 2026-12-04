/**
 * Geometrie des Öl-Kontor-Symbols.
 *
 * Idee: Das „Ö“ von Öl – eine goldene Scheibe (Ölfilm, Fassdeckel von oben), deren Innenraum
 * (die „Punze“ des O) als Öltropfen geformt ist, und deren zwei Umlautpunkte zugleich zwei Tropfen sind.
 * Unten rechts liegt eine Deep-Amber-Sichel für Tiefe. Zeichenfläche: 64 × 66.
 */

export const SYMBOL_BOX = { x: 8, y: 4.7, w: 48, h: 59.3 };

export const DISK = { cx: 32, cy: 40, r: 24 };

/** Scheibe (Kreis) als Pfad */
export const DISK_PATH = 'M32 16 A24 24 0 1 1 31.99 16 Z';

/** Tropfenförmige Punze (Negativraum) */
export const HOLE_PATH = 'M32 23 L41.95 37.8 A12 12 0 1 1 22.05 37.8 Z';

/** Umlautpunkte */
export const DOTS = [
  { cx: 24, cy: 8.4, r: 3.7 },
  { cx: 40, cy: 8.4, r: 3.7 },
] as const;

/** Sichel unten rechts */
export const CRESCENT_PATH = 'M55.64 35.83 A24 24 0 0 1 20 60.78 A32 32 0 0 0 55.64 35.83 Z';

/** Einzelner Öltropfen (für Illustrationen/Animationen) */
export const DROP_PATH = 'M32 3 C38 14 56 28 56 48 A24 24 0 0 1 8 48 C8 28 26 14 32 3 Z';
