import 'server-only';
import { getContent } from '@/lib/content';
import { resolveMedia, resolveMediaUrl } from '@/lib/media-url';

export type BrandAssets = {
  /** Eigene Favicon-URL (WebP-Variante aus der Medienbibliothek) oder null → mitgelieferte Dateien */
  favicon: string | null;
  appleIcon: string | null;
  /** Standard-Open-Graph-Bild (URL, ggf. relativ) oder null → /brand/og-image.png */
  ogImage: string | null;
  ogDims: { width: number; height: number } | null;
};

/** Im Admin hinterlegte Marken-Dateien (Logo, Favicon, Open-Graph-Bild). Leer = mitgelieferte Standarddateien. */
export async function getBrandAssets(): Promise<BrandAssets> {
  const b = await getContent('global.brand');
  const [favicon, appleIcon, ogImage, ogMedia] = await Promise.all([
    resolveMediaUrl(b.favicon, 192),
    resolveMediaUrl(b.favicon, 180),
    resolveMediaUrl(b.ogImage, 1600),
    resolveMedia(b.ogImage),
  ]);
  return {
    favicon: favicon ?? null,
    appleIcon: appleIcon ?? null,
    ogImage: ogImage ?? null,
    ogDims: ogMedia?.width && ogMedia?.height ? { width: Math.min(ogMedia.width, 1600), height: Math.round((Math.min(ogMedia.width, 1600) / ogMedia.width) * ogMedia.height) } : null,
  };
}
