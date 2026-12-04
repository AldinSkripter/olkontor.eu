'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { db } from '@/lib/db';
import { defineAction, fz, UserError } from '@/lib/admin/action';
import { invalidate } from '@/lib/cache';
import { isSafeHref, slugify } from '@/lib/services/cms';
import { reorder, runPlain } from '@/components/admin/cms/server';

const href = fz
  .optStr(500)
  .refine((v) => !v || (isSafeHref(v) && v.length > 0), 'Nur interne Pfade (/…) oder https://-Adressen erlaubt.');

const itemBase = {
  id: z.string().max(40).optional(),
  title: fz.req('Titel', 120),
  summary: fz.req('Kurztext', 500),
  href,
  published: fz.bool,
};

async function uniqueSlug(model: 'service' | 'targetGroup', title: string, ignoreId?: string) {
  const base = slugify(title) || 'eintrag';
  for (let i = 0; i < 50; i++) {
    const slug = i === 0 ? base : `${base}-${i + 1}`;
    const hit =
      model === 'service' ? await db.service.findUnique({ where: { slug } }) : await db.targetGroup.findUnique({ where: { slug } });
    if (!hit || hit.id === ignoreId) return slug;
  }
  return `${base}-${Date.now()}`;
}

async function nextOrder(model: 'service' | 'targetGroup' | 'oilType') {
  const agg =
    model === 'service'
      ? await db.service.aggregate({ _max: { sortOrder: true } })
      : model === 'targetGroup'
        ? await db.targetGroup.aggregate({ _max: { sortOrder: true } })
        : await db.oilType.aggregate({ _max: { sortOrder: true } });
  return (agg._max.sortOrder ?? -1) + 1;
}

export const saveService = defineAction({ schema: z.object(itemBase), role: 'user' }, async (i, ctx) => {
  if (i.id) {
    await db.service.update({ where: { id: i.id }, data: { title: i.title, summary: i.summary, href: i.href ?? null, published: i.published } });
    await ctx.log('service.update', 'service', i.id);
  } else {
    const s = await db.service.create({
      data: { title: i.title, summary: i.summary, href: i.href ?? null, published: i.published, slug: await uniqueSlug('service', i.title), sortOrder: await nextOrder('service') },
    });
    await ctx.log('service.create', 'service', s.id);
  }
  invalidate('data:');
  revalidatePath('/admin/leistungen');
  return { message: 'Leistung gespeichert.' };
});

export const saveTargetGroup = defineAction({ schema: z.object(itemBase), role: 'user' }, async (i, ctx) => {
  if (i.id) {
    await db.targetGroup.update({ where: { id: i.id }, data: { title: i.title, summary: i.summary, href: i.href ?? null, published: i.published } });
    await ctx.log('targetgroup.update', 'targetGroup', i.id);
  } else {
    const s = await db.targetGroup.create({
      data: { title: i.title, summary: i.summary, href: i.href ?? null, published: i.published, slug: await uniqueSlug('targetGroup', i.title), sortOrder: await nextOrder('targetGroup') },
    });
    await ctx.log('targetgroup.create', 'targetGroup', s.id);
  }
  invalidate('data:');
  revalidatePath('/admin/leistungen');
  return { message: 'Zielgruppe gespeichert.' };
});

const oilSchema = z.object({
  id: z.string().max(40).optional(),
  label: fz.req('Bezeichnung', 120),
  description: fz.optStr(300),
  acceptedHint: fz.bool,
  showInForm: fz.bool,
  published: fz.bool,
});

export const saveOilType = defineAction({ schema: oilSchema, role: 'user' }, async (i, ctx) => {
  if (i.showInForm && !i.acceptedHint) throw new UserError('Abgrenzungen („wird nicht abgeholt“) dürfen nicht im Anfrageformular zur Auswahl stehen.', { showInForm: 'Nicht kombinierbar mit „Wird abgeholt“ = aus.' });
  const data = { label: i.label, description: i.description ?? null, acceptedHint: i.acceptedHint, showInForm: i.showInForm, published: i.published };
  if (i.id) {
    await db.oilType.update({ where: { id: i.id }, data });
    await ctx.log('oiltype.update', 'oilType', i.id);
  } else {
    const o = await db.oilType.create({ data: { ...data, sortOrder: await nextOrder('oilType') } });
    await ctx.log('oiltype.create', 'oilType', o.id);
  }
  invalidate('data:');
  revalidatePath('/admin/leistungen');
  return { message: 'Ölart gespeichert.' };
});

type Model = 'service' | 'targetGroup' | 'oilType';
const MODELS: Model[] = ['service', 'targetGroup', 'oilType'];
const TAB: Record<Model, string> = { service: 'leistungen', targetGroup: 'zielgruppen', oilType: 'oelarten' };

async function listOrdered(model: Model) {
  const sel = { select: { id: true }, orderBy: [{ sortOrder: 'asc' as const }, { id: 'asc' as const }] };
  return model === 'service' ? db.service.findMany(sel) : model === 'targetGroup' ? db.targetGroup.findMany(sel) : db.oilType.findMany(sel);
}

export async function deleteListItem(formData: FormData) {
  const model = String(formData.get('model')) as Model;
  const id = String(formData.get('id') ?? '');
  const back = `/admin/leistungen?tab=${TAB[model] ?? 'leistungen'}`;
  await runPlain('user', back, async (ctx) => {
    if (!MODELS.includes(model)) throw new UserError('Ungültige Anfrage.');
    if (model === 'service') await db.service.delete({ where: { id } });
    else if (model === 'targetGroup') await db.targetGroup.delete({ where: { id } });
    else await db.oilType.delete({ where: { id } });
    invalidate('data:');
    await ctx.log(`${model}.delete`, model, id);
    return 'Eintrag gelöscht.';
  });
}

export async function moveListItem(formData: FormData) {
  const model = String(formData.get('model')) as Model;
  const id = String(formData.get('id') ?? '');
  const dir = formData.get('dir') === 'up' ? 'up' : 'down';
  const back = `/admin/leistungen?tab=${TAB[model] ?? 'leistungen'}`;
  await runPlain('user', back, async () => {
    if (!MODELS.includes(model)) throw new UserError('Ungültige Anfrage.');
    const next = reorder(await listOrdered(model), id, dir);
    await db.$transaction(
      next.map((x, idx) =>
        model === 'service'
          ? db.service.update({ where: { id: x.id }, data: { sortOrder: idx } })
          : model === 'targetGroup'
            ? db.targetGroup.update({ where: { id: x.id }, data: { sortOrder: idx } })
            : db.oilType.update({ where: { id: x.id }, data: { sortOrder: idx } }),
      ),
    );
    invalidate('data:');
    return 'Reihenfolge geändert.';
  });
}
