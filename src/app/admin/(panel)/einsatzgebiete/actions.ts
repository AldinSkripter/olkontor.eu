'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { db } from '@/lib/db';
import { defineAction, fz, UserError } from '@/lib/admin/action';
import { invalidate } from '@/lib/cache';
import { SLUG_RE, slugify, validateLanding } from '@/lib/services/cms';
import { reorder, runPlain } from '@/components/admin/cms/server';

const schema = z.object({
  id: z.string().max(40).optional(),
  name: fz.req('Name', 80),
  slug: fz.str(60),
  kind: z.enum(['CITY', 'REGION']),
  confirmed: fz.bool,
  landingEnabled: fz.bool,
  headline: fz.optStr(160),
  intro: fz.optStr(1500),
  body: fz.optStr(12000),
  seoTitle: fz.optStr(120),
  seoDescription: fz.optStr(300),
});

/** Speichert ein Einsatzgebiet. Landingpages werden nur bei bestätigtem Gebiet und eigenem, einzigartigem Inhalt aktiviert. */
export const saveArea = defineAction({ schema, role: 'user' }, async (i, ctx) => {
  const slug = i.slug ? slugify(i.slug) : slugify(i.name);
  if (!slug || !SLUG_RE.test(slug)) throw new UserError('Bitte einen gültigen Slug angeben.', { slug: 'Nur Kleinbuchstaben, Ziffern und Bindestriche.' });
  const clash = await db.serviceArea.findUnique({ where: { slug } });
  if (clash && clash.id !== i.id) throw new UserError('Dieser Slug ist bereits vergeben.', { slug: 'Bereits vergeben.' });

  const others = await db.serviceArea.findMany({ where: i.id ? { NOT: { id: i.id } } : {}, select: { name: true, intro: true, body: true } });
  const problem = validateLanding({ name: i.name, confirmed: i.confirmed, landingEnabled: i.landingEnabled, intro: i.intro, body: i.body }, others);
  if (problem) throw new UserError(problem, { landingEnabled: problem });

  const data = {
    name: i.name,
    slug,
    kind: i.kind,
    confirmed: i.confirmed,
    landingEnabled: i.landingEnabled,
    headline: i.headline ?? null,
    intro: i.intro ?? null,
    body: i.body ?? null,
    seoTitle: i.seoTitle ?? null,
    seoDescription: i.seoDescription ?? null,
  };
  if (i.id) {
    await db.serviceArea.update({ where: { id: i.id }, data });
    await ctx.log('area.update', 'serviceArea', i.id, { confirmed: i.confirmed, landing: i.landingEnabled });
  } else {
    const max = await db.serviceArea.aggregate({ _max: { sortOrder: true } });
    const a = await db.serviceArea.create({ data: { ...data, sortOrder: (max._max.sortOrder ?? -1) + 1 } });
    await ctx.log('area.create', 'serviceArea', a.id);
  }
  invalidate('data:');
  revalidatePath('/admin/einsatzgebiete');
  return { message: i.landingEnabled ? 'Gespeichert. Die Landingpage ist aktiv.' : 'Einsatzgebiet gespeichert.' };
});

export async function deleteArea(formData: FormData) {
  const id = String(formData.get('id') ?? '');
  await runPlain('user', '/admin/einsatzgebiete', async (ctx) => {
    await db.serviceArea.delete({ where: { id } });
    invalidate('data:');
    await ctx.log('area.delete', 'serviceArea', id);
    return 'Einsatzgebiet gelöscht.';
  });
}

export async function moveArea(formData: FormData) {
  const id = String(formData.get('id') ?? '');
  const dir = formData.get('dir') === 'up' ? 'up' : 'down';
  await runPlain('user', '/admin/einsatzgebiete', async () => {
    const list = await db.serviceArea.findMany({ select: { id: true }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] });
    const next = reorder(list, id, dir);
    await db.$transaction(next.map((x, idx) => db.serviceArea.update({ where: { id: x.id }, data: { sortOrder: idx } })));
    invalidate('data:');
    return 'Reihenfolge geändert.';
  });
}
