import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { MEDIA_CONTENT_TYPES, parseMediaFileName } from '@/lib/media/detect';
import { env } from '@/lib/env';

export const dynamic = 'force-dynamic';

const notFound = () => new Response('Nicht gefunden', { status: 404, headers: { 'Cache-Control': 'no-store' } });

/** Öffentliche Auslieferung hochgeladener Medien. Nur UUID-Namen mit erlaubter Endung werden bedient. */
export async function GET(req: Request, ctx: { params: Promise<{ file: string[] }> }) {
  const { file } = await ctx.params;
  if (!Array.isArray(file) || file.length !== 1) return notFound();
  const parsed = parseMediaFileName(file[0]);
  if (!parsed) return notFound();

  const root = path.resolve(env.mediaDir);
  const full = path.resolve(root, file[0]);
  if (path.dirname(full) !== root) return notFound(); // Pfadtraversal ausschließen (zusätzlich zur Regex)

  let st;
  try {
    st = await stat(full);
    if (!st.isFile()) return notFound();
  } catch {
    return notFound();
  }
  const etag = `"${st.size.toString(16)}-${Math.floor(st.mtimeMs).toString(16)}"`;
  const baseHeaders: Record<string, string> = {
    ETag: etag,
    'Cache-Control': 'public, max-age=31536000, immutable',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; sandbox",
    'Cross-Origin-Resource-Policy': 'same-site',
  };
  if (req.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers: baseHeaders });

  const data = await readFile(full);
  const type = MEDIA_CONTENT_TYPES[parsed.ext] ?? 'application/octet-stream';
  return new Response(new Uint8Array(data), {
    headers: {
      ...baseHeaders,
      'Content-Type': type,
      'Content-Length': String(data.length),
      ...(parsed.ext === 'pdf' ? { 'Content-Disposition': 'inline; filename="dokument.pdf"' } : {}),
    },
  });
}
