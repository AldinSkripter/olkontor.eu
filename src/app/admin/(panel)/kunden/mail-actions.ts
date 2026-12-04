'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { db } from '@/lib/db';
import { defineAction, UserError } from '@/lib/admin/action';
import { sendEmail } from '@/lib/email/send';
import { canEmailCustomer, PLACEHOLDER_MARK } from '@/lib/services/crm';

const schema = z.object({
  target: z.enum(['customer', 'inquiry', 'message']),
  id: z.string().min(5).max(40),
  subject: z.string().trim().min(1, 'Betreff ist erforderlich.').max(200, 'Betreff ist zu lang.'),
  body: z.string().trim().min(10, 'Bitte geben Sie einen Text ein.').max(8000, 'Der Text ist zu lang.'),
});

/**
 * Einzelne, manuell bearbeitete E-Mail an einen Kontakt (Kunde, Anfrage, Kontaktnachricht).
 * Es gibt bewusst keinen Massenversand. Bei Kunden ohne Anfrage/Geschäftsbeziehung muss der Kanal E-Mail freigegeben sein.
 */
export const sendMailAction = defineAction({ schema }, async (input, ctx) => {
  if (input.body.includes(PLACEHOLDER_MARK) || /\[Hier [^\]]*\]/.test(input.body) || input.subject.includes(PLACEHOLDER_MARK)) {
    throw new UserError(`Der Text enthält noch einen Platzhalter in eckigen Klammern (z. B. „${PLACEHOLDER_MARK}“). Bitte ersetzen Sie ihn vor dem Senden.`, {
      body: 'Platzhalter ersetzen.',
    });
  }

  let to = '';
  let name = '';
  let customerId: string | null = null;
  const related = { type: input.target, id: input.id };
  let revalidate: string[] = [];

  if (input.target === 'customer') {
    const c = await db.customer.findUnique({
      where: { id: input.id },
      include: { _count: { select: { inquiries: true, offers: true, pickups: true, messages: true } } },
    });
    if (!c) throw new UserError('Kunde nicht gefunden.');
    const allowed = canEmailCustomer(c);
    if (!allowed.ok) throw new UserError(allowed.reason ?? 'E-Mail nicht erlaubt.');
    to = c.email!;
    name = c.contactPerson || c.companyName;
    customerId = c.id;
    revalidate = [`/admin/kunden/${c.id}`];
  } else if (input.target === 'inquiry') {
    const i = await db.inquiry.findUnique({ where: { id: input.id } });
    if (!i) throw new UserError('Anfrage nicht gefunden.');
    to = i.email;
    name = i.contactPerson;
    customerId = i.customerId;
    revalidate = [`/admin/anfragen/${i.id}`, '/admin/anfragen'];
  } else {
    const m = await db.contactMessage.findUnique({ where: { id: input.id } });
    if (!m) throw new UserError('Nachricht nicht gefunden.');
    to = m.email;
    name = m.name;
    customerId = m.customerId;
    revalidate = [`/admin/nachrichten/${m.id}`, '/admin/nachrichten'];
  }

  const res = await sendEmail({
    template: 'custom',
    to,
    subject: input.subject,
    body: input.body,
    vars: { name },
    related,
  });
  if (!res.ok) {
    revalidate.forEach((p) => revalidatePath(p));
    throw new UserError(`Die E-Mail konnte nicht gesendet werden: ${res.error ?? 'Unbekannter Fehler'}. Sie ist im E-Mail-Protokoll gespeichert und kann dort erneut gesendet werden.`);
  }

  if (customerId) {
    await db.communication.create({
      data: { customerId, type: 'EMAIL', direction: 'AUSGEHEND', subject: input.subject, body: input.body, authorName: ctx.user.name },
    });
    await db.customer.update({ where: { id: customerId }, data: { lastContactAt: new Date() } });
    revalidate.push(`/admin/kunden/${customerId}`);
  }
  if (input.target === 'inquiry') {
    await db.inquiry.updateMany({ where: { id: input.id, status: { in: ['NEU', 'IN_BEARBEITUNG'] } }, data: { status: 'BEANTWORTET' } });
  }
  if (input.target === 'message') {
    await db.contactMessage.update({ where: { id: input.id }, data: { status: 'BEANTWORTET' } });
  }
  await ctx.log('email.sent_manual', input.target, input.id, { to, subject: input.subject });
  revalidate.forEach((p) => revalidatePath(p));
  return { message: `E-Mail an ${to} wurde gesendet.` };
});
