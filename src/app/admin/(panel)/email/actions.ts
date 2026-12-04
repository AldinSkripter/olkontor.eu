'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth/session';
import { audit } from '@/lib/audit';
import { getClientIp } from '@/lib/request';
import { defineAction, fz, UserError } from '@/lib/admin/action';
import { EMAIL_TEMPLATES, EMAIL_TEMPLATE_BY_KEY, type EmailTemplateKey } from '@/lib/email/templates';
import { renderEmail } from '@/lib/email/render';
import { resendEmail, sendEmail } from '@/lib/email/send';
import { getCompany } from '@/lib/settings';
import { rateLimit } from '@/lib/rate-limit';
import { emailSampleData, isDefaultTemplate, validateTemplateText } from '@/lib/services/settings-admin';

const KEYS = EMAIL_TEMPLATES.map((t) => t.key) as [EmailTemplateKey, ...EmailTemplateKey[]];

const templateSchema = z.object({
  key: z.enum(KEYS),
  subject: fz.req('Betreff', 200),
  body: fz.req('Text', 8000),
  enabled: fz.bool,
});

export const saveTemplateAction = defineAction({ schema: templateSchema, role: 'admin' }, async (input, ctx) => {
  const def = EMAIL_TEMPLATE_BY_KEY.get(input.key)!;
  const { errors } = validateTemplateText(input.key, input.subject, input.body);
  if (Object.keys(errors).length) throw new UserError('Bitte prüfen Sie Betreff und Text.', errors);
  const enabled = def.locked ? true : input.enabled;
  // Standardtext + aktiv = keine Überschreibung nötig
  if (isDefaultTemplate(input.key, input.subject, input.body, enabled)) {
    await db.emailTemplate.deleteMany({ where: { key: input.key } });
  } else {
    await db.emailTemplate.upsert({
      where: { key: input.key },
      create: { key: input.key, subject: input.subject, body: input.body, enabled },
      update: { subject: input.subject, body: input.body, enabled },
    });
  }
  await ctx.log('email_template.saved', 'email_template', input.key, { enabled });
  return { message: 'Vorlage gespeichert.' };
});

const testSchema = z.object({ key: z.enum(KEYS), subject: fz.req('Betreff', 200), body: fz.req('Text', 8000) });

/** Sendet die (ggf. noch ungespeicherte) Vorlage mit Beispieldaten an die eigene Adresse. */
export const sendTestMailAction = defineAction({ schema: testSchema, role: 'admin' }, async (input, ctx) => {
  const { errors } = validateTemplateText(input.key, input.subject, input.body);
  if (Object.keys(errors).length) throw new UserError('Bitte prüfen Sie Betreff und Text.', errors);
  if (!(await rateLimit(`mail-test:${ctx.user.id}`, 6, 600)).ok) throw new UserError('Zu viele Testmails. Bitte warten Sie einige Minuten.');
  const company = await getCompany();
  const sample = emailSampleData(input.key, company.siteUrl);
  const res = await sendEmail({
    template: 'custom',
    to: ctx.user.email,
    subject: `[TEST] ${input.subject}`,
    body: input.body,
    vars: sample.vars,
    summary: sample.summary,
    related: { type: 'template-test', id: input.key },
  });
  await ctx.log('email_template.test_sent', 'email_template', input.key, { ok: res.ok });
  return res.ok ? { message: `Testnachricht an ${ctx.user.email} gesendet.` } : { ok: false, error: `Versand fehlgeschlagen: ${res.error ?? 'unbekannter Fehler'}` };
});

/** Live-Vorschau (rein lesend, nichts wird gespeichert oder gesendet). */
export async function previewTemplateAction(key: string, subject: string, body: string): Promise<{ subject: string; html: string }> {
  await requireAdmin();
  if (!EMAIL_TEMPLATE_BY_KEY.has(key as EmailTemplateKey) || subject.length > 400 || body.length > 10_000) return { subject: '', html: '' };
  const company = await getCompany();
  const sample = emailSampleData(key as EmailTemplateKey, company.siteUrl);
  const r = renderEmail({ subject, body, vars: sample.vars, summary: sample.summary, company, siteUrl: company.siteUrl || undefined });
  return { subject: r.subject, html: r.html.replace('cid:logo@oelkontor', '/brand/logo-email-dark.png') };
}

export async function resetTemplateAction(formData: FormData) {
  const user = await requireAdmin();
  const key = String(formData.get('key') ?? '');
  if (!EMAIL_TEMPLATE_BY_KEY.has(key as EmailTemplateKey)) redirect('/admin/email');
  await db.emailTemplate.deleteMany({ where: { key } });
  await audit({ action: 'email_template.reset', userId: user.id, userEmail: user.email, entityType: 'email_template', entityId: key, ip: await getClientIp() });
  redirect(`/admin/email/${key}?ok=${encodeURIComponent('Vorlage auf Standard zurückgesetzt.')}`);
}

/** Wiederholt den Versand eines protokollierten E-Mails; aktualisiert bei Erfolg den Status der zugehörigen Anfrage/Nachricht. */
export async function resendLogAction(formData: FormData) {
  const user = await requireAdmin();
  const id = String(formData.get('id') ?? '');
  const log = await db.emailLog.findUnique({ where: { id } });
  if (!log) redirect('/admin/email/protokoll');
  const res = await resendEmail(id);
  if (res.ok && log.relatedId) {
    if (log.template === 'inquiry_admin') await db.inquiry.updateMany({ where: { id: log.relatedId }, data: { adminMailStatus: 'SENT' } });
    if (log.template === 'inquiry_received') await db.inquiry.updateMany({ where: { id: log.relatedId }, data: { customerMailStatus: 'SENT' } });
    if (log.template === 'contact_admin') await db.contactMessage.updateMany({ where: { id: log.relatedId }, data: { adminMailStatus: 'SENT' } });
    if (log.template === 'contact_received') await db.contactMessage.updateMany({ where: { id: log.relatedId }, data: { customerMailStatus: 'SENT' } });
  }
  await audit({ action: 'email.resent', userId: user.id, userEmail: user.email, entityType: 'email_log', entityId: id, meta: { ok: res.ok }, ip: await getClientIp() });
  const q = res.ok ? `ok=${encodeURIComponent('E-Mail wurde erneut gesendet.')}` : `fehler=${encodeURIComponent(`Versand fehlgeschlagen: ${res.error ?? 'unbekannt'}`)}`;
  redirect(`/admin/email/protokoll/${id}?${q}`);
}
