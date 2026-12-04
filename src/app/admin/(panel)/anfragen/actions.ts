'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { requireAdmin } from '@/lib/auth/session';
import { audit } from '@/lib/audit';
import { getClientIp } from '@/lib/request';
import { db } from '@/lib/db';
import { defineAction, fz, UserError } from '@/lib/admin/action';
import { INQUIRY_STATUS_LABEL } from '@/lib/labels';
import type { InquiryStatus } from '@/generated/prisma/enums';

const statusSchema = z.object({
  id: z.string().min(5).max(40),
  status: z.enum(Object.keys(INQUIRY_STATUS_LABEL) as [InquiryStatus, ...InquiryStatus[]], { error: 'Ungültiger Status.' }),
});

export const setInquiryStatus = defineAction({ schema: statusSchema }, async (input, ctx) => {
  const i = await db.inquiry.findUnique({ where: { id: input.id }, select: { status: true, customerId: true } });
  if (!i) throw new UserError('Anfrage nicht gefunden.');
  await db.inquiry.update({ where: { id: input.id }, data: { status: input.status } });
  await ctx.log('inquiry.status', 'inquiry', input.id, { from: i.status, to: input.status });
  revalidatePath(`/admin/anfragen/${input.id}`);
  revalidatePath('/admin/anfragen');
  revalidatePath('/admin');
  return { message: `Status: ${INQUIRY_STATUS_LABEL[input.status]}` };
});

const noteSchema = z.object({ id: z.string().min(5).max(40), internalNote: fz.optStr(4000) });

export const saveInquiryNote = defineAction({ schema: noteSchema }, async (input, ctx) => {
  await db.inquiry.update({ where: { id: input.id }, data: { internalNote: input.internalNote ?? null } });
  await ctx.log('inquiry.note', 'inquiry', input.id);
  revalidatePath(`/admin/anfragen/${input.id}`);
  return { message: 'Notiz gespeichert.' };
});

/** Anfrage endgültig löschen (nur Administratoren), z. B. Spam */
export async function deleteInquiryAndGo(formData: FormData) {
  const user = await requireAdmin();
  const id = String(formData.get('id') ?? '');
  if (id.length < 5 || id.length > 40) redirect('/admin/anfragen?fehler=Ung%C3%BCltige+Anfrage');
  await db.emailLog.deleteMany({ where: { relatedType: 'inquiry', relatedId: id } });
  await db.inquiry.delete({ where: { id } }).catch(() => undefined);
  await audit({ action: 'inquiry.deleted', userId: user.id, userEmail: user.email, entityType: 'inquiry', entityId: id, ip: await getClientIp() });
  revalidatePath('/admin/anfragen');
  revalidatePath('/admin');
  redirect('/admin/anfragen?ok=Anfrage+gel%C3%B6scht');
}
