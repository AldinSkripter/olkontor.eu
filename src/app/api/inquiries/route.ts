import { after } from 'next/server';
import { inquirySchema } from '@/lib/validation/public-forms';
import { flattenZodErrors } from '@/lib/validation/common';
import { json, looksLikeBot, publicGuard } from '@/lib/api';
import { notifyInquiry, submitInquiry } from '@/lib/services/inquiries';
import { logError } from '@/lib/log';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const guard = await publicGuard(req, 'inquiry', { perHour: 6, perDay: 15 });
  if ('error' in guard) return guard.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ ok: false, error: 'Ungültige Anfrage.' }, 400);
  }
  const parsed = inquirySchema.safeParse(body);
  if (!parsed.success) {
    return json({ ok: false, error: 'Bitte prüfen Sie Ihre Angaben.', fieldErrors: flattenZodErrors(parsed.error) }, 422);
  }
  if (looksLikeBot(parsed.data)) {
    // Bots erhalten eine unauffällige Erfolgsmeldung
    return json({ ok: true, requestNumber: 'ANF-0000-0000' });
  }
  try {
    const res = await submitInquiry(parsed.data, guard);
    if (!res.duplicate) after(() => notifyInquiry(res.id));
    return json({ ok: true, requestNumber: res.requestNumber });
  } catch (e) {
    await logError('api/inquiries', e);
    return json({ ok: false, error: 'Ihre Anfrage konnte gerade nicht gespeichert werden. Bitte rufen Sie uns an oder versuchen Sie es später erneut.' }, 500);
  }
}
