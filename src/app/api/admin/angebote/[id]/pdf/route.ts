import { NextResponse } from 'next/server';
import { getApiUser } from '@/lib/auth/session';
import { audit } from '@/lib/audit';
import { logError } from '@/lib/log';
import { loadOfferDoc } from '@/lib/services/offers';
import { offerFileName } from '@/lib/services/offers-logic';
import { buildOfferPdf } from '@/lib/pdf/offer';

export const dynamic = 'force-dynamic';

/**
 * Angebots-PDF.
 * - ?vorschau=1 → Admin-Vorschau (inline); bei unvollständigen Firmendaten mit Wasserzeichen.
 * - ?download=1 → Download; nur bei vollständigen Firmendaten, sonst 409.
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ error: 'Nicht angemeldet.' }, { status: 401 });
  const { id } = await params;
  const sp = new URL(req.url).searchParams;
  const preview = sp.get('vorschau') === '1';
  const download = sp.get('download') === '1';

  const doc = await loadOfferDoc(id);
  if (!doc) return NextResponse.json({ error: 'Angebot nicht gefunden.' }, { status: 404 });
  if (!doc.readiness.ready && !preview) {
    return NextResponse.json({ error: 'PDF gesperrt: Firmendaten unvollständig.', missing: doc.readiness.missing }, { status: 409 });
  }
  try {
    const pdf = await buildOfferPdf(id, { preview: preview || !doc.readiness.ready });
    if (download) await audit({ action: 'offer.pdf_download', userId: user.id, userEmail: user.email, entityType: 'offer', entityId: id });
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `${download ? 'attachment' : 'inline'}; filename="${offerFileName(doc.offer.offerNumber)}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (e) {
    await logError('offer-pdf', e, { id });
    return NextResponse.json({ error: 'Das PDF konnte nicht erzeugt werden.' }, { status: 500 });
  }
}
