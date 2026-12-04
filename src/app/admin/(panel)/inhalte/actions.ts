'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { defineAction, UserError } from '@/lib/admin/action';
import { CONTENT, type ContentKey, discardContentDraft, publishContent, resetContentToDefault, saveContentDraft } from '@/lib/content';
import type { GroupDef } from '@/lib/content/types';
import { sanitizeContentValues } from '@/lib/services/cms';

const schema = z.object({
  key: z.string().min(1).max(100),
  intent: z.enum(['save', 'publish', 'discard', 'reset']),
  values: z.string().max(400_000).optional(),
});

/** Speichert/veröffentlicht/verwirft Inhalte einer Registry-Gruppe. Jeder angemeldete Benutzer (Admin/Editor) darf Inhalte pflegen. */
export const saveContentAction = defineAction({ schema, role: 'user' }, async (input, ctx) => {
  if (!(input.key in CONTENT)) throw new UserError('Unbekannte Inhaltsgruppe.');
  const key = input.key as ContentKey;
  const group = CONTENT[key] as GroupDef;
  const base = `/admin/inhalte/${encodeURIComponent(key)}`;

  if (input.intent === 'discard') {
    await discardContentDraft(key);
    await ctx.log('content.discard', 'content', key);
    redirect(`${base}?ok=${encodeURIComponent('Entwurf verworfen.')}&r=${Date.now()}`);
  }
  if (input.intent === 'reset') {
    await resetContentToDefault(key);
    await ctx.log('content.reset', 'content', key);
    redirect(`${base}?ok=${encodeURIComponent('Auf Standardtexte zurückgesetzt.')}&r=${Date.now()}`);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(input.values ?? '{}');
  } catch {
    throw new UserError('Die übermittelten Daten sind ungültig.');
  }
  const { values, errors } = sanitizeContentValues(group, parsed);
  if (Object.keys(errors).length) throw new UserError('Bitte prüfen Sie die markierten Felder.', errors);

  await saveContentDraft(key, values, ctx.user.email);
  if (input.intent === 'publish') {
    await publishContent(key, ctx.user.email);
    await ctx.log('content.publish', 'content', key);
  } else {
    await ctx.log('content.draft', 'content', key);
  }
  revalidatePath('/admin/inhalte');
  revalidatePath(base);
  return {
    message: input.intent === 'publish' ? 'Gespeichert und veröffentlicht. Die Änderung ist auf der Website sichtbar.' : 'Entwurf gespeichert. Auf der Website erst nach dem Veröffentlichen sichtbar (Vorschau möglich).',
  };
});
