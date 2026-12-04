/**
 * Datei-Erkennung und Namensvalidierung für Medien (rein, ohne Server-Abhängigkeiten).
 * Die Erkennung erfolgt ausschließlich über „Magic Bytes“ – Dateiendung und vom Browser gemeldeter Typ werden ignoriert.
 */

export type DetectedFile = {
  kind: 'image' | 'document';
  ext: 'jpg' | 'png' | 'webp' | 'avif' | 'gif' | 'pdf';
  mime: string;
};

export const MAX_UPLOAD_BYTES = 9 * 1024 * 1024; // 9 MB je Datei (Proxy-Body-Limit von Next liegt bei 10 MB je Anfrage)

const startsWith = (buf: Uint8Array, bytes: number[], offset = 0) => bytes.every((b, i) => buf[offset + i] === b);
const ascii = (buf: Uint8Array, from: number, to: number) => String.fromCharCode(...buf.subarray(from, to));

export function detectFileType(buf: Uint8Array): DetectedFile | null {
  if (buf.length < 12) return null;
  if (startsWith(buf, [0xff, 0xd8, 0xff])) return { kind: 'image', ext: 'jpg', mime: 'image/jpeg' };
  if (startsWith(buf, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { kind: 'image', ext: 'png', mime: 'image/png' };
  const head6 = ascii(buf, 0, 6);
  if (head6 === 'GIF87a' || head6 === 'GIF89a') return { kind: 'image', ext: 'gif', mime: 'image/gif' };
  if (ascii(buf, 0, 4) === 'RIFF' && ascii(buf, 8, 12) === 'WEBP') return { kind: 'image', ext: 'webp', mime: 'image/webp' };
  if (ascii(buf, 4, 8) === 'ftyp') {
    // AVIF: Major Brand „avif“/„avis“ oder als kompatible Marke aufgeführt
    const boxSize = Math.min((buf[0] << 24) | (buf[1] << 16) | (buf[2] << 8) | buf[3], 64, buf.length);
    const brands = ascii(buf, 8, Math.max(boxSize, 12));
    if (/avif|avis/.test(brands)) return { kind: 'image', ext: 'avif', mime: 'image/avif' };
  }
  if (ascii(buf, 0, 5) === '%PDF-') return { kind: 'document', ext: 'pdf', mime: 'application/pdf' };
  return null;
}

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const NAME_RE = new RegExp(`^(${UUID})(?:-(\\d{3,4})\\.webp|\\.(jpg|png|webp|avif|gif|pdf))$`);

export type ParsedMediaName = { fileBase: string; ext: string; width?: number };

/** Strenge Prüfung des Dateinamens aus der URL. Nur UUID + optional Breite + erlaubte Endung. */
export function parseMediaFileName(name: string): ParsedMediaName | null {
  const m = NAME_RE.exec(name);
  if (!m) return null;
  if (m[2]) return { fileBase: m[1], ext: 'webp', width: Number(m[2]) };
  return { fileBase: m[1], ext: m[3] };
}

export const MEDIA_CONTENT_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  avif: 'image/avif',
  gif: 'image/gif',
  pdf: 'application/pdf',
};

export const STANDARD_WIDTHS = [480, 960, 1600, 2560] as const;
export const MAX_IMAGE_WIDTH = 2560;

/** Breiten der zu erzeugenden WebP-Varianten für ein Bild der Breite `width`. */
export function variantWidths(width: number): number[] {
  const w = Math.min(width, MAX_IMAGE_WIDTH);
  const out = STANDARD_WIDTHS.filter((s) => s < w) as number[];
  out.push(w);
  return [...new Set(out)];
}
