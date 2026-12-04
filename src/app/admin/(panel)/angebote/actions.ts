'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { defineAction, fz, UserError } from '@/lib/admin/action';
import { requireUser } from '@/lib/auth/session';
import { audit } from '@/lib/audit';
import { getClientIp } from '@/lib/request';
import { logError } from '@/lib/log';
import { zOptDate, zReqDate, dayKeyOf } from '@/lib/services/pickups-logic';
import {
  createOffer, deleteOfferDraft, duplicateOffer, sendOffer, setOfferOutcome, updateOfferDraft, type ManualStatus, type OfferInput,
} from '@/lib/services/offers';

const offerSchema = z
  .object({
    id: fz.optStr(40),
    inquiryId: fz.optStr(40),
    customerId: fz.req('Kunde', 40),
    offerDate: zReqDate('Datum'),
    validUntil: zOptDate,
    oilType: fz.optStr(200),
    estimatedQuantity: fz.optStr(200),
    conditions: fz.optStr(6000),
    pickupAgreement: fz.optStr(4000),
    additionalTerms: fz.optStr(4000),
    notes: fz.optStr(4000),
  })
  .superRefine((v, ctx) => {
    if (v.validUntil && v.offerDate && dayKeyOf(v.validUntil) < dayKeyOf(v.offerDate)) {
      ctx.addIssue({ code: 'custom', path: ['validUntil'], message: 'Die Gültigkeit darf nicht vor dem Angebotsdatum enden.' });
    }
  });

export const saveOfferAction = defineAction({ schema: offerSchema, role: 'user' }, async (input, ctx) => {
  const { id, ...rest } = input;
  const data: OfferInput = rest;
  if (!id) {
    const o = await createOffer(data, ctx.user);
    await ctx.log('offer.created', 'offer', o.id, { number: o.offerNumber, customerId: data.customerId });
    redirect(`/admin/angebote/${o.id}?ok=${encodeURIComponent('Entwurf wurde gespeichert.')}`);
  }
  await updateOfferDraft(id, data);
  await ctx.log('offer.updated', 'offer', id);
  return { message: 'Entwurf gespeichert.' };
});

async function withRedirect(id: string, fn: () => Promise<string>) {
  let target: string;
  try {
    target = `/admin/angebote/${id}?ok=${encodeURIComponent(await fn())}`;
  } catch (e) {
    if (e instanceof UserError) target = `/admin/angebote/${id}?fehler=${encodeURIComponent(e.message)}`;
    else {
      await logError('offer-action', e, { id });
      target = `/admin/angebote/${id}?fehler=${encodeURIComponent('Die Aktion konnte nicht ausgeführt werden (siehe Fehlerprotokoll).')}`;
    }
  }
  redirect(target);
}

export async function sendOfferAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get('id') ?? '');
  await withRedirect(id, async () => {
    await sendOffer(id, user);
    await audit({ action: 'offer.sent', userId: user.id, userEmail: user.email, entityType: 'offer', entityId: id, ip: await getClientIp() });
    return 'Angebot wurde per E-Mail mit PDF versendet.';
  });
}

export async function outcomeAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get('id') ?? '');
  const status = String(formData.get('status') ?? '');
  if (!['ANGENOMMEN', 'ABGELEHNT', 'ABGELAUFEN'].includes(status)) redirect(`/admin/angebote/${id}`);
  await withRedirect(id, async () => {
    await setOfferOutcome(id, status as ManualStatus);
    await audit({ action: `offer.${status.toLowerCase()}`, userId: user.id, userEmail: user.email, entityType: 'offer', entityId: id, ip: await getClientIp() });
    return status === 'ANGENOMMEN' ? 'Annahme wurde vermerkt; Kundenstatus aktualisiert.' : 'Status wurde aktualisiert.';
  });
}

export async function duplicateAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get('id') ?? '');
  let newId = id;
  let error: string | null = null;
  try {
    const o = await duplicateOffer(id);
    newId = o.id;
    await audit({ action: 'offer.duplicated', userId: user.id, userEmail: user.email, entityType: 'offer', entityId: o.id, meta: { from: id }, ip: await getClientIp() });
  } catch (e) {
    if (!(e instanceof UserError)) throw e;
    error = e.message;
  }
  redirect(error ? `/admin/angebote/${id}?fehler=${encodeURIComponent(error)}` : `/admin/angebote/${newId}?ok=${encodeURIComponent('Kopie als neuer Entwurf angelegt.')}`);
}

export async function deleteOfferAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get('id') ?? '');
  try {
    await deleteOfferDraft(id);
    await audit({ action: 'offer.deleted', userId: user.id, userEmail: user.email, entityType: 'offer', entityId: id, ip: await getClientIp() });
  } catch (e) {
    if (e instanceof UserError) redirect(`/admin/angebote/${id}?fehler=${encodeURIComponent(e.message)}`);
    throw e;
  }
  redirect(`/admin/angebote?ok=${encodeURIComponent('Entwurf wurde gelöscht.')}`);
}
