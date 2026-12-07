'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { defineAction, fz, UserError } from '@/lib/admin/action';
import { db } from '@/lib/db';
import { centsField } from '@/lib/services/invoice-logic';
import { isTradeCategory } from '@/lib/trade';

const listingSchema = z.object({
  id: z.union([z.literal(''), z.cuid()]),
  title: fz.req('Titel', 120),
  category: z.string().refine(isTradeCategory, 'Bitte wählen Sie eine Kategorie.'),
  description: fz.req('Beschreibung', 2400),
  price: z.union([z.literal('').transform(() => null), centsField.refine((value) => value > 0 && value <= 2_000_000_000, 'Bitte einen Verkaufspreis bis 20.000.000 € eingeben.')]),
  imageRef: z.union([z.literal(''), z.string().regex(/^m:c[a-z0-9]{24}$/)]),
  published: fz.bool,
});

export const saveListing = defineAction({ schema: listingSchema, role: 'user' }, async (input, ctx) => {
  if (input.imageRef && !await db.media.findFirst({ where: { id: input.imageRef.slice(2), kind: 'image' }, select: { id: true } })) {
    throw new UserError('Bitte wählen Sie ein vorhandenes Bild.');
  }
  const { id, price, imageRef, ...fields } = input;
  const data = { ...fields, priceCents: price, imageRef: imageRef || null };
  const entry = id ? await db.tradeListing.update({ where: { id }, data }) : await db.tradeListing.create({ data });
  await ctx.log(id ? 'trade.updated' : 'trade.created', 'trade', entry.id);
  revalidatePath('/fahrzeughandel');
  revalidatePath('/admin/fahrzeughandel');
  redirect('/admin/fahrzeughandel');
});

export const archiveListing = defineAction({ schema: z.object({ id: z.cuid() }), role: 'user' }, async ({ id }, ctx) => {
  await db.tradeListing.update({ where: { id }, data: { published: false } });
  await ctx.log('trade.unpublished', 'trade', id);
  revalidatePath('/fahrzeughandel');
  revalidatePath('/admin/fahrzeughandel');
  return { message: 'Das Angebot wurde ausgeblendet.' };
});
