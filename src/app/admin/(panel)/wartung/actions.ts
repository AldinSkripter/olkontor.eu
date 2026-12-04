'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { defineAction, fz } from '@/lib/admin/action';
import { saveSettings } from '@/lib/settings';
import { invalidate } from '@/lib/cache';

const schema = z.object({
  enabled: fz.bool,
  title: fz.req('Überschrift', 120),
  message: fz.str(600),
  until: fz.str(120),
});

export const saveMaintenanceAction = defineAction({ schema, role: 'admin' }, async (input, ctx) => {
  await saveSettings({
    'maintenance.enabled': input.enabled,
    'maintenance.title': input.title,
    'maintenance.message': input.message,
    'maintenance.until': input.until,
  });
  invalidate('proxy:');
  await ctx.log(input.enabled ? 'maintenance.enabled' : 'maintenance.disabled', 'settings', 'maintenance');
  revalidatePath('/admin', 'layout');
  return {
    message: input.enabled
      ? 'Wartungsmodus ist AKTIV. Besucher sehen jetzt die Wartungsseite (HTTP 503); Sie bleiben im Admin und auf der Website angemeldet sichtbar.'
      : 'Wartungsmodus ist aus. Die Website ist wieder für alle erreichbar.',
  };
});
