import 'server-only';
import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { env } from '@/lib/env';
import { MAX_IMAGE_WIDTH, MAX_UPLOAD_BYTES, detectFileType, variantWidths } from './detect';

export class MediaError extends Error {}

export const mediaRoot = () => path.resolve(env.mediaDir);

export type ProcessedMedia = {
  fileBase: string;
  ext: string;
  mime: string;
  kind: 'image' | 'document';
  size: number;
  width: number | null;
  height: number | null;
  variants: number[];
};

async function ensureRoot() {
  await mkdir(mediaRoot(), { recursive: true });
}

/**
 * Prüft und verarbeitet eine hochgeladene Datei:
 * Erkennung per Magic Bytes, Neu-Kodierung (EXIF/GPS entfernt, Ausrichtung angewendet), Begrenzung auf 2560 px,
 * WebP-Varianten. Dateinamen sind reine UUIDs – der Originalname wird nie als Pfad verwendet.
 */
export async function processUpload(buf: Buffer): Promise<ProcessedMedia> {
  if (buf.length === 0) throw new MediaError('Die Datei ist leer.');
  if (buf.length > MAX_UPLOAD_BYTES) throw new MediaError(`Die Datei ist zu groß (max. ${Math.floor(MAX_UPLOAD_BYTES / 1024 / 1024)} MB).`);
  const type = detectFileType(buf);
  if (!type) throw new MediaError('Dateityp nicht erlaubt. Zulässig sind JPEG, PNG, WebP, AVIF, GIF und PDF (SVG wird aus Sicherheitsgründen nicht angenommen).');

  const fileBase = randomUUID();
  const root = mediaRoot();
  await ensureRoot();
  const written: string[] = [];
  const put = async (name: string, data: Buffer) => {
    const p = path.join(root, name);
    await writeFile(p, data, { flag: 'wx' });
    written.push(p);
  };

  try {
    if (type.kind === 'document') {
      await put(`${fileBase}.${type.ext}`, buf);
      return { fileBase, ext: type.ext, mime: type.mime, kind: 'document', size: buf.length, width: null, height: null, variants: [] };
    }

    const animated = type.ext === 'gif';
    let pipeline = sharp(buf, { limitInputPixels: 60_000_000, failOn: 'error', animated })
      .rotate()
      .resize({ width: MAX_IMAGE_WIDTH, withoutEnlargement: true });
    switch (type.ext) {
      case 'jpg':
        pipeline = pipeline.jpeg({ quality: 86, mozjpeg: true });
        break;
      case 'png':
        pipeline = pipeline.png({ compressionLevel: 9 });
        break;
      case 'webp':
        pipeline = pipeline.webp({ quality: 85, effort: 4 });
        break;
      case 'avif':
        pipeline = pipeline.avif({ quality: 60 });
        break;
      case 'gif':
        pipeline = pipeline.gif();
        break;
    }
    const { data, info } = await pipeline.toBuffer({ resolveWithObject: true });
    const width = info.width;
    const height = info.pageHeight ?? info.height;
    if (!width || !height) throw new MediaError('Das Bild konnte nicht gelesen werden.');

    await put(`${fileBase}.${type.ext}`, data);
    const widths = variantWidths(width);
    for (const w of widths) {
      const v = await sharp(data, { animated: false, failOn: 'error' })
        .resize({ width: w, withoutEnlargement: true })
        .webp({ quality: 82, effort: 4 })
        .toBuffer();
      await put(`${fileBase}-${w}.webp`, v);
    }
    return { fileBase, ext: type.ext, mime: type.mime, kind: 'image', size: data.length, width, height, variants: widths };
  } catch (e) {
    await Promise.all(written.map((p) => unlink(p).catch(() => undefined)));
    if (e instanceof MediaError) throw e;
    throw new MediaError('Das Bild konnte nicht verarbeitet werden (beschädigt oder nicht unterstützt).');
  }
}

export async function removeMediaFiles(m: { fileBase: string; ext: string; variants: number[] }) {
  const root = mediaRoot();
  const names = [`${m.fileBase}.${m.ext}`, ...m.variants.map((w) => `${m.fileBase}-${w}.webp`)];
  await Promise.all(names.map((n) => unlink(path.join(root, n)).catch(() => undefined)));
}

/** Anzeigename aus dem Dateinamen des Uploads (nur zur Anzeige, nie als Pfad). */
export function displayName(original: string): string {
  const base = original.split(/[\\/]/).pop() ?? 'Datei';
  return base.replace(/[\u0000-\u001F\u007F<>"]/g, '').trim().slice(0, 120) || 'Datei';
}
