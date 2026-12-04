'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { db } from '@/lib/db';
import { defineAction, UserError } from '@/lib/admin/action';
import { invalidate } from '@/lib/cache';
import { removeMediaFiles } from '@/lib/media/store';
import { findMediaUsage, scrubMediaReferences } from '@/lib/media/usage';
import { runPlain } from '@/components/admin/cms/server';

const altSchema = z.object({ id: z.string().min(1).max(40), alt: z.string().trim().max(300) });

/** Alt-Text bearbeiten (Admin und Editor). */
export const saveMediaAlt = defineAction({ schema: altSchema, role: 'user' }, async (input, ctx) => {
  const m = await db.media.findUnique({ where: { id: input.id } });
  if (!m) throw new UserError('Medium nicht gefunden.');
  await db.media.update({ where: { id: m.id }, data: { alt: input.alt || null } });
  invalidate('media:');
  await ctx.log('media.alt', 'media', m.id);
  revalidatePath(`/admin/medien/${m.id}`);
  revalidatePath('/admin/medien');
  return { message: input.alt ? 'Alt-Text gespeichert.' : 'Alt-Text entfernt – bitte beschreiben Sie das Bild für Barrierefreiheit und SEO.' };
});

/** Löschen nur für Administratoren (Dateien + Datensatz); Referenzen in Inhalten werden entfernt. */
export async function deleteMedia(formData: FormData) {
  const id = String(formData.get('id') ?? '');
  await runPlain('admin', '/admin/medien', async (ctx) => {
    const m = await db.media.findUnique({ where: { id } });
    if (!m) throw new UserError('Medium nicht gefunden.');
    const usage = await findMediaUsage(id);
    await scrubMediaReferences(id);
    await removeMediaFiles(m);
    await db.media.delete({ where: { id } });
    invalidate('media:');
    invalidate('content:');
    await ctx.log('media.delete', 'media', id, { name: m.originalName, usage: usage.length });
    return usage.length ? `Gelöscht. ${usage.length} Verwendung(en) in Inhalten wurden entfernt.` : 'Medium gelöscht.';
  });
}
