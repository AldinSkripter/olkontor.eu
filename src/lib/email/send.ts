import 'server-only';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import nodemailer from 'nodemailer';
import { db } from '@/lib/db';
import { getCompany, getSettings } from '@/lib/settings';
import { logError } from '@/lib/log';
import { rateLimit } from '@/lib/rate-limit';
import { EMAIL_TEMPLATE_BY_KEY, type EmailTemplateKey } from './templates';
import { renderEmail, safeLine, type SummaryRows } from './render';

export type AttachmentRef =
  | { kind: 'offer-pdf'; offerId: string; filename: string }
  | { kind: 'invoice-pdf'; invoiceId: string; filename: string };

export type SendOptions = {
  template: EmailTemplateKey | 'custom';
  to: string;
  vars?: Record<string, string | undefined>;
  summary?: SummaryRows;
  /** Überschreibt Betreff/Text der Vorlage (z. B. manuell im Admin bearbeitet) */
  subject?: string;
  body?: string;
  replyTo?: string;
  attachments?: AttachmentRef[];
  related?: { type: string; id: string };
  /** Pro Empfänger begrenzen (Schutz vor Mail-Bombing über öffentliche Formulare) */
  limitPerRecipient?: { max: number; windowSec: number };
};

export type SendResult = { ok: boolean; logId: string; error?: string };

async function getTransportConfig() {
  const a = await getSettings();
  const host = String(a['smtp.host'] ?? '').trim();
  const fromAddress = String(a['smtp.fromAddress'] ?? '').trim();
  if (!host || !fromAddress) return null;
  const security = String(a['smtp.security'] ?? 'starttls');
  const port = Number(a['smtp.port'] ?? (security === 'ssl' ? 465 : 587));
  const user = String(a['smtp.user'] ?? '').trim();
  const pass = String(a['smtp.password'] ?? '');
  return {
    host,
    port,
    security,
    user,
    pass,
    fromAddress,
    fromName: safeLine(String(a['smtp.fromName'] ?? '')) || 'Öl-Kontor',
    adminRecipient: String(a['smtp.adminRecipient'] ?? '').trim(),
  };
}

function buildTransport(cfg: NonNullable<Awaited<ReturnType<typeof getTransportConfig>>>) {
  return nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.security === 'ssl',
    requireTLS: cfg.security === 'starttls',
    ignoreTLS: cfg.security === 'none',
    auth: cfg.user ? { user: cfg.user, pass: cfg.pass } : undefined,
    tls: { minVersion: 'TLSv1.2' },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 25_000,
  });
}

export async function getAdminRecipient(): Promise<string | null> {
  const cfg = await getTransportConfig();
  const company = await getCompany();
  return cfg?.adminRecipient || company.email || null;
}

/** Vorlage laden: DB-Überschreibung (falls vorhanden) oder Standard. */
export async function resolveTemplate(key: EmailTemplateKey) {
  const def = EMAIL_TEMPLATE_BY_KEY.get(key)!;
  const row = await db.emailTemplate.findUnique({ where: { key } });
  return {
    def,
    subject: row?.subject ?? def.subject,
    body: row?.body ?? def.body,
    enabled: def.locked ? true : (row?.enabled ?? true),
  };
}

async function logoAttachment() {
  const file = path.join(process.cwd(), 'public', 'brand', 'logo-email-dark.png');
  return { filename: 'logo.png', content: await readFile(file), cid: 'logo@oelkontor', contentType: 'image/png' };
}

async function resolveAttachments(refs: AttachmentRef[] | undefined) {
  const out: { filename: string; content: Buffer; contentType: string }[] = [];
  for (const ref of refs ?? []) {
    if (ref.kind === 'offer-pdf') {
      const { buildOfferPdf } = await import('@/lib/pdf/offer');
      out.push({ filename: ref.filename, content: await buildOfferPdf(ref.offerId), contentType: 'application/pdf' });
    } else if (ref.kind === 'invoice-pdf') {
      const row = await db.invoice.findUnique({ where: { id: ref.invoiceId }, select: { pdf: true } });
      if (!row) throw new Error('Rechnung nicht gefunden.');
      out.push({ filename: ref.filename, content: Buffer.from(row.pdf), contentType: 'application/pdf' });
    }
  }
  return out;
}

async function deliver(logId: string, isNew = false): Promise<SendResult> {
  const log = await db.emailLog.findUnique({ where: { id: logId } });
  if (!log) return { ok: false, logId, error: 'Protokolleintrag nicht gefunden.' };
  if (log.relatedType !== 'invoice' || !log.relatedId) return deliverMessage(log);
  const id = log.relatedId;
  const sendingAt = new Date();
  const claim = await db.invoice.updateMany({
    where: { id, OR: [{ sendingAt: null }, { sendingAt: { lt: new Date(sendingAt.getTime() - 120_000) } }] },
    data: { sendingAt },
  });
  if (!claim.count) {
    const error = 'Für diese Rechnung läuft bereits ein E-Mail-Versand.';
    if (isNew) await db.emailLog.update({ where: { id: logId }, data: { status: 'FAILED', error } });
    return { ok: false, logId, error };
  }
  try {
    return await deliverMessage(log);
  } finally {
    await db.invoice.updateMany({ where: { id, sendingAt }, data: { sendingAt: null } });
  }
}

async function deliverMessage(log: NonNullable<Awaited<ReturnType<typeof db.emailLog.findUnique>>>): Promise<SendResult> {
  const logId = log.id;
  const cfg = await getTransportConfig();
  if (!cfg) {
    const error = 'SMTP ist nicht konfiguriert (Einstellungen → E-Mail).';
    await db.emailLog.update({ where: { id: logId }, data: { status: 'FAILED', error, attempts: { increment: 1 } } });
    return { ok: false, logId, error };
  }
  try {
    const refs = (log.attachments as AttachmentRef[] | null) ?? undefined;
    const attachments = [await logoAttachment(), ...(await resolveAttachments(refs))];
    const company = await getCompany();
    const replyTo = company.email && company.email !== cfg.fromAddress ? company.email : undefined;
    await buildTransport(cfg).sendMail({
      from: { name: cfg.fromName, address: cfg.fromAddress },
      to: log.toAddress,
      replyTo: log.replyTo ?? replyTo,
      subject: log.subject,
      html: log.html,
      text: log.text,
      attachments,
    });
    await db.emailLog.update({
      where: { id: logId },
      data: { status: 'SENT', sentAt: new Date(), error: null, attempts: { increment: 1 } },
    });
    return { ok: true, logId };
  } catch (e) {
    const error = e instanceof Error ? e.message.slice(0, 500) : 'Unbekannter Fehler beim Versand';
    await db.emailLog.update({ where: { id: logId }, data: { status: 'FAILED', error, attempts: { increment: 1 } } });
    await logError('email', e, { logId, to: log.toAddress });
    return { ok: false, logId, error };
  }
}

/** Rendert, protokolliert (PENDING) und versendet. Wirft nie – Fehler werden protokolliert und können erneut versendet werden. */
export async function sendEmail(opts: SendOptions): Promise<SendResult> {
  const company = await getCompany();
  let subject = opts.subject;
  let body = opts.body;
  if (opts.template !== 'custom') {
    const tpl = await resolveTemplate(opts.template);
    if (!tpl.enabled) return { ok: false, logId: '', error: 'Vorlage ist deaktiviert.' };
    subject ??= tpl.subject;
    body ??= tpl.body;
  }
  if (!subject || !body) return { ok: false, logId: '', error: 'Betreff oder Text fehlt.' };

  if (opts.limitPerRecipient) {
    const r = await rateLimit(`mail:to:${opts.to.toLowerCase()}`, opts.limitPerRecipient.max, opts.limitPerRecipient.windowSec);
    if (!r.ok) return { ok: false, logId: '', error: 'Empfängerlimit erreicht.' };
  }

  const rendered = renderEmail({ subject, body, vars: opts.vars ?? {}, summary: opts.summary, company, siteUrl: company.siteUrl || undefined });
  const log = await db.emailLog.create({
    data: {
      template: opts.template,
      toAddress: safeLine(opts.to),
      replyTo: opts.replyTo ? safeLine(opts.replyTo) : undefined,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
      attachments: (opts.attachments ?? undefined) as never,
      relatedType: opts.related?.type,
      relatedId: opts.related?.id,
    },
  });
  return deliver(log.id, true);
}

export async function resendEmail(logId: string): Promise<SendResult> {
  return deliver(logId);
}

/** SMTP-Verbindung prüfen und (optional) Testnachricht senden. */
export async function testSmtp(sendTestTo?: string): Promise<{ ok: boolean; message: string }> {
  const cfg = await getTransportConfig();
  if (!cfg) return { ok: false, message: 'Bitte zuerst SMTP-Host und Absenderadresse speichern.' };
  try {
    const transport = buildTransport(cfg);
    await transport.verify();
    if (sendTestTo) {
      const company = await getCompany();
      const r = renderEmail({
        subject: 'SMTP-Test – {{firma}}',
        body: 'Dies ist eine Testnachricht.\n\nWenn Sie diese E-Mail lesen, funktioniert der Versand aus dem Administrationsbereich.',
        vars: {},
        company,
        siteUrl: company.siteUrl || undefined,
      });
      await transport.sendMail({
        from: { name: cfg.fromName, address: cfg.fromAddress },
        to: sendTestTo,
        subject: r.subject,
        html: r.html,
        text: r.text,
        attachments: [await logoAttachment()],
      });
      return { ok: true, message: `Verbindung erfolgreich. Testnachricht an ${sendTestTo} gesendet.` };
    }
    return { ok: true, message: 'Verbindung und Anmeldung beim SMTP-Server erfolgreich.' };
  } catch (e) {
    return { ok: false, message: `Fehler: ${e instanceof Error ? e.message : 'Unbekannt'}` };
  }
}
