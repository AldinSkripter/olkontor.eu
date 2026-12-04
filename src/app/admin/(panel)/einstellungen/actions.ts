'use server';

import { z } from 'zod';
import { defineAction, UserError } from '@/lib/admin/action';
import { saveSettingsGroup } from '@/lib/services/settings-admin';
import { markSmtpTested } from '@/lib/services/checklist';
import { testSmtp } from '@/lib/email/send';
import { rateLimit } from '@/lib/rate-limit';
import { SETTING_GROUPS } from '@/lib/settings-defs';

const GROUPS = SETTING_GROUPS.map((g) => g.id) as [string, ...string[]];

/** Speichert eine Einstellungsgruppe (alle Felder serverseitig validiert). Das Audit-Log enthält nur Schlüssel, keine Werte. */
export const saveGroupAction = defineAction(
  { schema: z.looseObject({ group: z.enum(GROUPS) }), role: 'admin' },
  async (input, ctx) => {
    const group = input.group as (typeof SETTING_GROUPS)[number]['id'];
    const res = await saveSettingsGroup(group, input as Record<string, unknown>);
    if (!res.ok) throw new UserError(res.fieldErrors['marketing.enabled'] ?? 'Bitte prüfen Sie die markierten Felder.', res.fieldErrors);
    await ctx.log('settings.saved', 'settings', group, { keys: res.changed });
    return { message: res.changed.length ? 'Einstellungen gespeichert.' : 'Keine Änderungen.' };
  },
);

const testSchema = z.object({ to: z.string().trim().max(254).optional() });

/** Prüft die gespeicherte SMTP-Konfiguration (Verbindung + optional Testmail). */
export const testSmtpAction = defineAction({ schema: testSchema, role: 'admin' }, async (input, ctx) => {
  const rl = await rateLimit(`smtp-test:${ctx.user.id}`, 6, 600);
  if (!rl.ok) throw new UserError('Zu viele Tests. Bitte warten Sie einige Minuten.');
  const to = input.to || undefined;
  if (to && !/^[^\s@<>]+@[^\s@<>]+\.[a-z]{2,}$/i.test(to)) throw new UserError('Bitte eine gültige Empfängeradresse eingeben.', { to: 'Ungültige E-Mail-Adresse.' });
  const res = await testSmtp(to);
  await markSmtpTested(res.ok);
  await ctx.log('smtp.tested', 'settings', 'smtp', { ok: res.ok, mail: !!to });
  return res.ok ? { message: res.message } : { ok: false, error: res.message };
});
