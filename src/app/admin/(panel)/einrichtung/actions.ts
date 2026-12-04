'use server';

import { z } from 'zod';
import { defineAction, fz, UserError } from '@/lib/admin/action';
import { CHECKLIST, saveChecklistRecord } from '@/lib/services/checklist';

const ids = CHECKLIST.filter((c) => c.manual).map((c) => c.id) as [string, ...string[]];

const schema = z.object({
  id: z.enum(ids),
  done: fz.bool,
  value: fz.optStr(500),
  note: fz.optStr(1000),
});

export const saveChecklistItemAction = defineAction({ schema, role: 'admin' }, async (input, ctx) => {
  const def = CHECKLIST.find((c) => c.id === input.id)!;
  if (input.done && def.valueLabel && def.required && !input.value) {
    throw new UserError('Bitte tragen Sie den bestätigten Wert ein.', { value: 'Erforderlich zum Bestätigen.' });
  }
  await saveChecklistRecord(input.id, { done: input.done, value: input.value, note: input.note });
  await ctx.log('checklist.saved', 'checklist', input.id, { done: input.done });
  return { message: input.done ? 'Als bestätigt gespeichert.' : 'Gespeichert (offen).' };
});
