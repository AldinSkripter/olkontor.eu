import { db } from '@/lib/db';
import { getApiUser } from '@/lib/auth/session';
import { audit } from '@/lib/audit';
import { clientIpFrom, sameOrigin } from '@/lib/request';
import { rateLimit } from '@/lib/rate-limit';
import { logError } from '@/lib/log';
import { invalidate } from '@/lib/cache';
import { MAX_UPLOAD_BYTES } from '@/lib/media/detect';
import { MediaError, displayName, processUpload } from '@/lib/media/store';

export const dynamic = 'force-dynamic';

const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

/** Liste für die Medienauswahl (Suche, nur Bilder oder alle). */
export async function GET(req: Request) {
  const user = await getApiUser();
  if (!user) return json({ error: 'Nicht angemeldet.' }, 401);
  const sp = new URL(req.url).searchParams;
  const q = (sp.get('q') ?? '').trim().slice(0, 80);
  const imagesOnly = sp.get('images') !== '0';
  const rows = await db.media.findMany({
    where: { ...(imagesOnly ? { kind: 'image' } : {}), ...(q ? { OR: [{ originalName: { contains: q, mode: 'insensitive' } }, { alt: { contains: q, mode: 'insensitive' } }] } : {}) },
    orderBy: { createdAt: 'desc' },
    take: 60,
  });
  return json({
    items: rows.map((m) => ({
      id: m.id,
      ref: `m:${m.id}`,
      name: m.originalName,
      alt: m.alt ?? '',
      kind: m.kind,
      width: m.width,
      height: m.height,
      url: thumb(m),
    })),
  });
}

function thumb(m: { fileBase: string; ext: string; kind: string; variants: number[] }) {
  if (m.kind !== 'image') return `/media/${m.fileBase}.${m.ext}`;
  const v = [...m.variants].sort((a, b) => a - b);
  const w = v.find((x) => x >= 480) ?? v[v.length - 1];
  return w ? `/media/${m.fileBase}-${w}.webp` : `/media/${m.fileBase}.${m.ext}`;
}

/** Upload einer einzelnen Datei (Feld „file“) – der Client sendet mehrere Dateien nacheinander. */
export async function POST(req: Request) {
  const user = await getApiUser();
  if (!user) return json({ ok: false, error: 'Nicht angemeldet.' }, 401);
  if (!sameOrigin(req)) return json({ ok: false, error: 'Ungültige Herkunft der Anfrage.' }, 403);
  const len = Number(req.headers.get('content-length') ?? '0');
  if (len > MAX_UPLOAD_BYTES + 1024 * 1024) return json({ ok: false, error: 'Die Datei ist zu groß.' }, 413);
  if (!(await rateLimit(`upload:${user.id}`, 120, 3600)).ok) return json({ ok: false, error: 'Zu viele Uploads. Bitte später erneut versuchen.' }, 429);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return json({ ok: false, error: 'Ungültige Anfrage.' }, 400);
  }
  const file = form.get('file');
  if (!(file instanceof File)) return json({ ok: false, error: 'Keine Datei übermittelt.' }, 400);
  if (file.size > MAX_UPLOAD_BYTES) return json({ ok: false, error: `„${displayName(file.name)}“ ist zu groß (max. 9 MB).` }, 413);

  try {
    const processed = await processUpload(Buffer.from(await file.arrayBuffer()));
    const media = await db.media.create({
      data: {
        fileBase: processed.fileBase,
        originalName: displayName(file.name),
        mime: processed.mime,
        kind: processed.kind,
        ext: processed.ext,
        size: processed.size,
        width: processed.width,
        height: processed.height,
        variants: processed.variants,
        alt: (String(form.get('alt') ?? '').trim().slice(0, 300)) || null,
      },
    });
    invalidate('media:');
    await audit({ action: 'media.upload', userId: user.id, userEmail: user.email, entityType: 'media', entityId: media.id, meta: { name: media.originalName, size: media.size }, ip: clientIpFrom(req.headers) });
    return json({ ok: true, id: media.id, ref: `m:${media.id}`, url: thumb(media), name: media.originalName });
  } catch (e) {
    if (e instanceof MediaError) return json({ ok: false, error: `„${displayName(file.name)}“: ${e.message}` }, 422);
    await logError('media.upload', e);
    return json({ ok: false, error: 'Der Upload ist fehlgeschlagen.' }, 500);
  }
}
