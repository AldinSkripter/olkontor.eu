'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { requireAdmin } from '@/lib/auth/session';
import { audit } from '@/lib/audit';
import { getClientIp } from '@/lib/request';
import { db } from '@/lib/db';
import { defineAction, fz, UserError } from '@/lib/admin/action';
import { MESSAGE_STATUS_LABEL } from '@/lib/labels';
import type { MessageStatus } from '@/generated/prisma/enums';

const statusSchema = z.object({
  id: z.string().min(5).max(40),
  status: z.enum(Object.keys(MESSAGE_STATUS_LABEL) as [MessageStatus, ...MessageStatus[]], { error: 'Ungültiger Status.' }),
});

export const setMessageStatus = defineAction({ schema: statusSchema }, async (input, ctx) => {
  const m = await db.contactMessage.findUnique({ where: { id: input.id }, select: { id: true } });
  if (!m) throw new UserError('Nachricht nicht gefunden.');
  await db.contactMessage.update({ where: { id: input.id }, data: { status: input.status } });
  await ctx.log('message.status', 'message', input.id, { to: input.status });
  revalidatePath(`/admin/nachrichten/${input.id}`);
  revalidatePath('/admin/nachrichten');
  revalidatePath('/admin');
  return { message: `Status: ${MESSAGE_STATUS_LABEL[input.status]}` };
});

export const saveMessageNote = defineAction({ schema: z.object({ id: z.string().min(5).max(40), internalNote: fz.optStr(4000) }) }, async (input, ctx) => {
  await db.contactMessage.update({ where: { id: input.id }, data: { internalNote: input.internalNote ?? null } });
  await ctx.log('message.note', 'message', input.id);
  revalidatePath(`/admin/nachrichten/${input.id}`);
  return { message: 'Notiz gespeichert.' };
});

/** Nachricht endgültig löschen (nur Administratoren) */
export async function deleteMessageAndGo(formData: FormData) {
  const user = await requireAdmin();
  const id = String(formData.get('id') ?? '');
  if (id.length < 5 || id.length > 40) redirect('/admin/nachrichten');
  await db.emailLog.deleteMany({ where: { relatedType: 'message', relatedId: id } });
  await db.contactMessage.delete({ where: { id } }).catch(() => undefined);
  await audit({ action: 'message.deleted', userId: user.id, userEmail: user.email, entityType: 'message', entityId: id, ip: await getClientIp() });
  revalidatePath('/admin/nachrichten');
  revalidatePath('/admin');
  redirect('/admin/nachrichten?ok=Nachricht+gel%C3%B6scht');
}
