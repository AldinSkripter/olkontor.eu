import { after } from 'next/server';
import { contactSchema } from '@/lib/validation/public-forms';
import { flattenZodErrors } from '@/lib/validation/common';
import { json, looksLikeBot, publicGuard } from '@/lib/api';
import { notifyContact, submitContact } from '@/lib/services/inquiries';
import { logError } from '@/lib/log';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const guard = await publicGuard(req, 'contact', { perHour: 6, perDay: 15 });
  if ('error' in guard) return guard.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ ok: false, error: 'Ungültige Anfrage.' }, 400);
  }
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return json({ ok: false, error: 'Bitte prüfen Sie Ihre Angaben.', fieldErrors: flattenZodErrors(parsed.error) }, 422);
  }
  if (looksLikeBot(parsed.data)) return json({ ok: true });
  try {
    const res = await submitContact(parsed.data, guard);
    if (!res.duplicate) after(() => notifyContact(res.id));
    return json({ ok: true });
  } catch (e) {
    await logError('api/contact', e);
    return json({ ok: false, error: 'Ihre Nachricht konnte gerade nicht gespeichert werden. Bitte rufen Sie uns an oder versuchen Sie es später erneut.' }, 500);
  }
}
