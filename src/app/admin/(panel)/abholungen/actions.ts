'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { defineAction, fz, UserError } from '@/lib/admin/action';
import { requireUser } from '@/lib/auth/session';
import { audit } from '@/lib/audit';
import { getClientIp } from '@/lib/request';
import { db } from '@/lib/db';
import { zDateTime } from '@/lib/services/pickups-logic';
import {
  createPickup, deletePickup, sendPickupMail, setPickupStatus, updatePickup, type PickupInput, type PickupMailKind,
} from '@/lib/services/pickups';

const STATUSES = ['GEPLANT', 'BESTAETIGT', 'ABGESCHLOSSEN', 'VERSCHOBEN', 'STORNIERT'] as const;

const pickupSchema = z.object({
  id: fz.optStr(40),
  customerId: fz.req('Kunde', 40),
  street: fz.optStr(120),
  postalCode: z
    .string()
    .trim()
    .regex(/^(\d{5})?$/, 'Bitte eine fünfstellige Postleitzahl eingeben.')
    .transform((v) => v || undefined),
  city: fz.optStr(80),
  scheduledAt: zDateTime('Geplanter Termin'),
  estimatedLiters: fz.int(0, 1_000_000),
  actualLiters: fz.num(0, 1_000_000),
  containerCount: fz.int(0, 10_000),
  pricePerLiter: fz.num(0, 1000),
  totalAmount: fz.num(0, 100_000_000),
  notes: fz.optStr(4000),
  status: z.enum(STATUSES, { error: 'Bitte einen Status wählen.' }),
});

export const savePickupAction = defineAction({ schema: pickupSchema, role: 'user' }, async (input, ctx) => {
  const { id, ...rest } = input;
  const data: PickupInput = rest;
  if (!id) {
    const p = await createPickup(data);
    await ctx.log('pickup.created', 'pickup', p.id, { number: p.pickupNumber, customerId: data.customerId });
    redirect(`/admin/abholungen/${p.id}?ok=${encodeURIComponent('Abholung wurde angelegt.')}`);
  }
  const res = await updatePickup(id, data);
  await ctx.log('pickup.updated', 'pickup', id, { status: data.status });
  if (res.rescheduled) await ctx.log('pickup.rescheduled', 'pickup', id, { from: res.before.scheduledAt.toISOString(), to: data.scheduledAt.toISOString() });
  if (res.becameDone) await ctx.log('pickup.completed', 'pickup', id, { liters: data.actualLiters });
  return { message: res.becameDone ? 'Abholung abgeschlossen und im Kundenprofil vermerkt.' : 'Änderungen gespeichert.' };
});

const mailSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(['confirmed', 'changed']),
  subject: fz.str(300),
  body: fz.str(8000),
  previousTerm: fz.optStr(100),
});

export const sendPickupMailAction = defineAction({ schema: mailSchema, role: 'user' }, async (input, ctx) => {
  await sendPickupMail(input.id, input.kind as PickupMailKind, { subject: input.subject, body: input.body, previousTerm: input.previousTerm }, { name: ctx.user.name });
  await ctx.log('pickup.mail_sent', 'pickup', input.id, { kind: input.kind });
  return { message: 'E-Mail wurde gesendet und im Kundenverlauf vermerkt.' };
});

/** Schnelle Statuswechsel (Bestätigen / Stornieren / Wieder planen) ohne das ganze Formular */
export async function quickStatusAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get('id') ?? '');
  const status = String(formData.get('status') ?? '');
  if (!id || !(STATUSES as readonly string[]).includes(status)) redirect('/admin/abholungen');
  const msg = 'Status geändert.';
  try {
    await setPickupStatus(id, status as (typeof STATUSES)[number]);
    await audit({ action: 'pickup.status', userId: user.id, userEmail: user.email, entityType: 'pickup', entityId: id, meta: { status }, ip: await getClientIp() });
  } catch (e) {
    if (e instanceof UserError) redirect(`/admin/abholungen/${id}?fehler=${encodeURIComponent(e.message)}`);
    throw e;
  }
  redirect(`/admin/abholungen/${id}?ok=${encodeURIComponent(msg)}`);
}

export async function deletePickupAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get('id') ?? '');
  const p = await db.pickup.findUnique({ where: { id }, select: { pickupNumber: true } });
  try {
    await deletePickup(id);
    await audit({ action: 'pickup.deleted', userId: user.id, userEmail: user.email, entityType: 'pickup', entityId: id, meta: { number: p?.pickupNumber }, ip: await getClientIp() });
  } catch (e) {
    if (e instanceof UserError) redirect(`/admin/abholungen/${id}?fehler=${encodeURIComponent(e.message)}`);
    throw e;
  }
  redirect(`/admin/abholungen?ok=${encodeURIComponent('Abholung wurde gelöscht.')}`);
}
