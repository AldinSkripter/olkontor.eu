'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { defineAction, UserError } from '@/lib/admin/action';
import { db } from '@/lib/db';
import { publishContent, saveContentDraft } from '@/lib/content';
import { invalidate } from '@/lib/cache';

const ref = z
  .string()
  .trim()
  .max(60)
  .refine((v) => v === '' || /^m:[a-z0-9]+$/i.test(v), 'Ungültige Bildauswahl.');

const schema = z.object({ logo: ref, logoDark: ref, favicon: ref, ogImage: ref });

/** Speichert Logo, Favicon und Open-Graph-Bild und veröffentlicht sofort (Marken-Änderungen sind kein Entwurf). */
export const saveBrandAction = defineAction({ schema, role: 'admin' }, async (input, ctx) => {
  const refs = Object.entries(input).filter(([, v]) => v);
  for (const [field, value] of refs) {
    const media = await db.media.findUnique({ where: { id: value.slice(2) } });
    if (!media || media.kind !== 'image') throw new UserError('Das gewählte Bild existiert nicht mehr.', { [field]: 'Bitte ein Bild aus der Medienbibliothek wählen.' });
    if (field === 'favicon' && media.width && media.height && (media.width < 192 || media.height < 192)) {
      throw new UserError('Das Favicon ist zu klein.', { favicon: 'Bitte mindestens 192 × 192 Pixel verwenden (empfohlen 512 × 512, quadratisch).' });
    }
    if (field === 'ogImage' && media.width && media.height && (media.width < 600 || media.height < 315)) {
      throw new UserError('Das Open-Graph-Bild ist zu klein.', { ogImage: 'Bitte mindestens 1200 × 630 Pixel verwenden.' });
    }
  }
  await saveContentDraft('global.brand', input, ctx.user.email);
  await publishContent('global.brand', ctx.user.email);
  invalidate('content:');
  invalidate('media:');
  await ctx.log('brand.update', 'content', 'global.brand', { fields: refs.map(([k]) => k) });
  revalidatePath('/', 'layout');
  return { message: 'Gespeichert. Favicon, Logo und Social-Bild sind sofort aktiv (Browser und soziale Netzwerke aktualisieren ihren Zwischenspeicher mit Verzögerung).' };
});
