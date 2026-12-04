'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { db } from '@/lib/db';
import { defineAction, fz } from '@/lib/admin/action';
import { invalidate } from '@/lib/cache';
import { reorder, runPlain } from '@/components/admin/cms/server';

const schema = z.object({
  id: z.string().max(40).optional(),
  question: fz.req('Frage', 300),
  answer: fz.req('Antwort', 4000),
  category: fz.optStr(80),
  published: fz.bool,
});

export const saveFaq = defineAction({ schema, role: 'user' }, async (i, ctx) => {
  const data = { question: i.question, answer: i.answer, category: i.category ?? null, published: i.published };
  if (i.id) {
    await db.faq.update({ where: { id: i.id }, data });
    await ctx.log('faq.update', 'faq', i.id);
  } else {
    const max = await db.faq.aggregate({ _max: { sortOrder: true } });
    const f = await db.faq.create({ data: { ...data, sortOrder: (max._max.sortOrder ?? -1) + 1 } });
    await ctx.log('faq.create', 'faq', f.id);
  }
  invalidate('data:');
  revalidatePath('/admin/faq');
  return { message: 'FAQ-Eintrag gespeichert.' };
});

export async function deleteFaq(formData: FormData) {
  const id = String(formData.get('id') ?? '');
  await runPlain('user', '/admin/faq', async (ctx) => {
    await db.faq.delete({ where: { id } });
    invalidate('data:');
    await ctx.log('faq.delete', 'faq', id);
    return 'Eintrag gelöscht.';
  });
}

export async function moveFaq(formData: FormData) {
  const id = String(formData.get('id') ?? '');
  const dir = formData.get('dir') === 'up' ? 'up' : 'down';
  await runPlain('user', '/admin/faq', async () => {
    const list = await db.faq.findMany({ select: { id: true }, orderBy: [{ sortOrder: 'asc' }, { question: 'asc' }] });
    const next = reorder(list, id, dir);
    await db.$transaction(next.map((x, idx) => db.faq.update({ where: { id: x.id }, data: { sortOrder: idx } })));
    invalidate('data:');
    return 'Reihenfolge geändert.';
  });
}
