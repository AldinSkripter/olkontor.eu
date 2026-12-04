'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { db } from '@/lib/db';
import { defineAction, fz, UserError } from '@/lib/admin/action';
import { invalidate } from '@/lib/cache';
import { CONTENT, getContentForEdit, publishContent, saveContentDraft, type ContentKey } from '@/lib/content';
import { isSafeImageRef, cleanText } from '@/lib/services/cms';
import { findRedirectLoop, normalizeFromPath, normalizeToPath } from '@/lib/services/redirects';
import { runPlain } from '@/components/admin/cms/server';

const seoSchema = z.object({
  key: z.string().min(1).max(100),
  metaTitle: fz.str(200),
  metaDescription: fz.str(400),
  ogImage: fz.str(200),
  noindex: fz.bool,
});

/** Schnellbearbeitung der SEO-Felder einer Seite; speichert und veröffentlicht (Admin und Editor). */
export const saveSeo = defineAction({ schema: seoSchema, role: 'user' }, async (i, ctx) => {
  const fields = (CONTENT as Record<string, { fields: Record<string, unknown> }>)[i.key]?.fields;
  if (!fields || !('metaTitle' in fields)) throw new UserError('Unbekannte Seite.');
  if (!isSafeImageRef(i.ogImage)) throw new UserError('Ungültige Bildreferenz.', { ogImage: 'Bitte ein Bild aus der Medienbibliothek wählen.' });
  const key = i.key as ContentKey;
  const current = await getContentForEdit(key);
  const next = {
    ...current.values,
    metaTitle: cleanText(i.metaTitle, false).trim(),
    metaDescription: cleanText(i.metaDescription, true).trim(),
    ogImage: i.ogImage,
    noindex: i.noindex,
  };
  await saveContentDraft(key, next, ctx.user.email);
  await publishContent(key, ctx.user.email);
  await ctx.log('seo.update', 'content', key, { noindex: i.noindex });
  revalidatePath('/admin/seo');
  return { message: 'SEO-Angaben gespeichert und veröffentlicht.' };
});

const redirectSchema = z.object({
  id: z.string().max(40).optional(),
  fromPath: z.string().trim().max(300),
  toPath: z.string().trim().max(600),
  code: z.enum(['301', '302']),
  enabled: fz.bool,
});

/** Weiterleitungen verwalten – nur Administratoren (wirken sich auf alle öffentlichen URLs aus). */
export const saveRedirect = defineAction({ schema: redirectSchema, role: 'admin' }, async (i, ctx) => {
  const from = normalizeFromPath(i.fromPath);
  if (!from.ok) throw new UserError(from.error, { fromPath: from.error });
  const to = normalizeToPath(i.toPath);
  if (!to.ok) throw new UserError(to.error, { toPath: to.error });

  const existing = await db.redirect.findMany({ where: { enabled: true, ...(i.id ? { NOT: { id: i.id } } : {}) } });
  const clash = await db.redirect.findUnique({ where: { fromPath: from.value } });
  if (clash && clash.id !== i.id) throw new UserError('Für diesen Quellpfad existiert bereits eine Weiterleitung.', { fromPath: 'Bereits vorhanden.' });
  if (i.enabled) {
    const loop = findRedirectLoop(from.value, to.value, new Map(existing.map((r) => [r.fromPath, r.toPath])));
    if (loop) throw new UserError(loop, { toPath: loop });
  } else if ((to.value.split(/[?#]/)[0].replace(/\/+$/, '') || '/') === from.value) {
    throw new UserError('Quelle und Ziel sind identisch.', { toPath: 'Quelle und Ziel sind identisch.' });
  }

  const data = { fromPath: from.value, toPath: to.value, code: Number(i.code), enabled: i.enabled };
  if (i.id) {
    await db.redirect.update({ where: { id: i.id }, data });
    await ctx.log('redirect.update', 'redirect', i.id, { from: from.value, to: to.value });
  } else {
    const r = await db.redirect.create({ data });
    await ctx.log('redirect.create', 'redirect', r.id, { from: from.value, to: to.value });
  }
  invalidate('proxy:redirects');
  revalidatePath('/admin/seo');
  return { message: 'Weiterleitung gespeichert.' };
});

export async function deleteRedirect(formData: FormData) {
  const id = String(formData.get('id') ?? '');
  await runPlain('admin', '/admin/seo?tab=weiterleitungen', async (ctx) => {
    await db.redirect.delete({ where: { id } });
    invalidate('proxy:redirects');
    await ctx.log('redirect.delete', 'redirect', id);
    return 'Weiterleitung gelöscht.';
  });
}
