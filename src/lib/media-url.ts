import 'server-only';
import { db } from '@/lib/db';
import { cached } from '@/lib/cache';

/**
 * Wandelt eine Medien-Referenz aus dem CMS in eine URL um.
 * Referenzen sind Medien-IDs ("m:<id>") oder feste Pfade/URLs (beginnen mit "/" oder "https://").
 * `width` wählt die nächstgrößere erzeugte WebP-Variante.
 */
export async function resolveMediaUrl(ref: string | undefined | null, width?: number): Promise<string | undefined> {
  if (!ref) return undefined;
  if (ref.startsWith('/') || ref.startsWith('https://')) return ref;
  if (!ref.startsWith('m:')) return undefined;
  const media = await cached(`media:${ref}`, 30_000, () => db.media.findUnique({ where: { id: ref.slice(2) } }));
  if (!media) return undefined;
  if (media.kind !== 'image' || media.ext === 'svg') return `/media/${media.fileBase}.${media.ext}`;
  const variants = [...media.variants].sort((a, b) => a - b);
  const pick = width ? (variants.find((v) => v >= width) ?? variants[variants.length - 1]) : variants[variants.length - 1];
  return pick ? `/media/${media.fileBase}-${pick}.webp` : `/media/${media.fileBase}.${media.ext}`;
}

export async function resolveMedia(ref: string | undefined | null) {
  if (!ref?.startsWith('m:')) return null;
  return cached(`media:${ref}`, 30_000, () => db.media.findUnique({ where: { id: ref.slice(2) } }));
}
