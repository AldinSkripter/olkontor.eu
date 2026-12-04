import 'server-only';
import { db } from '@/lib/db';
import { getSettings } from '@/lib/settings';
import { purgeExpiredRateLimits } from '@/lib/rate-limit';
import type { CustomerStatus } from '@/generated/prisma/enums';

export type Retention = { inquiryMonths: number; messageMonths: number; emailLogDays: number; auditDays: number };

export const DEFAULT_RETENTION: Retention = { inquiryMonths: 24, messageMonths: 12, emailLogDays: 90, auditDays: 365 };
/** Technische Daten ohne Personenbezug werden nach festen Fristen bereinigt */
export const ERROR_LOG_DAYS = 180;
const TOKEN_GRACE_DAYS = 1;

export type Cutoffs = { inquiries: Date; messages: Date; emailLog: Date; audit: Date; errorLog: Date; tokens: Date };

const addMonths = (d: Date, m: number) => {
  const r = new Date(d);
  r.setMonth(r.getMonth() - m);
  return r;
};
const addDays = (d: Date, n: number) => new Date(d.getTime() - n * 86_400_000);

/** Rein: Stichtage aus Aufbewahrungsfristen. */
export function retentionCutoffs(now: Date, r: Retention): Cutoffs {
  return {
    inquiries: addMonths(now, r.inquiryMonths),
    messages: addMonths(now, r.messageMonths),
    emailLog: addDays(now, r.emailLogDays),
    audit: addDays(now, r.auditDays),
    errorLog: addDays(now, ERROR_LOG_DAYS),
    tokens: addDays(now, TOKEN_GRACE_DAYS),
  };
}

/** Kunden in diesen Status gelten als „aktive Geschäftsbeziehung“ – deren Anfragen werden nicht automatisch gelöscht. */
export const ACTIVE_CUSTOMER_STATUSES: CustomerStatus[] = ['AKTIV', 'ANGEBOT_ANGENOMMEN', 'ANGEBOT_VERSENDET', 'ANGEBOT_ERSTELLT'];
export const CLOSED_INQUIRY_STATUSES = ['ERLEDIGT', 'SPAM', 'ARCHIVIERT'] as const;

export async function getRetention(): Promise<Retention> {
  const s = await getSettings();
  const n = (k: string, d: number) => (typeof s[k] === 'number' && (s[k] as number) > 0 ? (s[k] as number) : d);
  return {
    inquiryMonths: n('privacy.retentionInquiryMonths', DEFAULT_RETENTION.inquiryMonths),
    messageMonths: n('privacy.retentionMessageMonths', DEFAULT_RETENTION.messageMonths),
    emailLogDays: n('privacy.retentionEmailLogDays', DEFAULT_RETENTION.emailLogDays),
    auditDays: n('privacy.retentionAuditDays', DEFAULT_RETENTION.auditDays),
  };
}

export type CleanupReport = {
  inquiries: number;
  contactMessages: number;
  emailLogs: number;
  auditLogs: number;
  sessions: number;
  resetTokens: number;
  rateLimits: number;
  errorLogs: number;
};

export const CLEANUP_LABELS: Record<keyof CleanupReport, string> = {
  inquiries: 'Abgeschlossene Anfragen ohne aktive Geschäftsbeziehung',
  contactMessages: 'Beantwortete/archivierte Kontaktnachrichten',
  emailLogs: 'E-Mail-Protokolleinträge',
  auditLogs: 'Audit-Log-Einträge',
  sessions: 'Abgelaufene Sitzungen',
  resetTokens: 'Abgelaufene/verwendete Passwort-Reset-Tokens',
  rateLimits: 'Abgelaufene Rate-Limit-Zähler',
  errorLogs: `Fehlerprotokoll (älter als ${ERROR_LOG_DAYS} Tage)`,
};

function inquiryWhere(c: Cutoffs) {
  return {
    status: { in: [...CLOSED_INQUIRY_STATUSES] },
    createdAt: { lt: c.inquiries },
    OR: [
      { customerId: null },
      {
        customer: {
          status: { notIn: ACTIVE_CUSTOMER_STATUSES },
          pickups: { none: {} },
          offers: { none: {} },
        },
      },
    ],
  };
}

/**
 * Zählt (dryRun) oder löscht die von den Aufbewahrungsfristen betroffenen Datensätze.
 * Kunden-Stammdaten werden hier NICHT automatisch gelöscht – dafür gibt es Export/Löschung/Anonymisierung im CRM.
 */
export async function runCleanup({ dryRun = true, now = new Date() }: { dryRun?: boolean; now?: Date } = {}): Promise<CleanupReport> {
  const c = retentionCutoffs(now, await getRetention());
  const where = {
    inquiries: inquiryWhere(c),
    messages: { status: { not: 'NEU' as const }, createdAt: { lt: c.messages } },
    emailLogs: { createdAt: { lt: c.emailLog } },
    auditLogs: { createdAt: { lt: c.audit } },
    sessions: { expiresAt: { lt: now } },
    resetTokens: { OR: [{ expiresAt: { lt: c.tokens } }, { usedAt: { lt: c.tokens } }] },
    errorLogs: { createdAt: { lt: c.errorLog } },
  };

  if (dryRun) {
    const [inquiries, contactMessages, emailLogs, auditLogs, sessions, resetTokens, rateLimits, errorLogs] = await Promise.all([
      db.inquiry.count({ where: where.inquiries }),
      db.contactMessage.count({ where: where.messages }),
      db.emailLog.count({ where: where.emailLogs }),
      db.auditLog.count({ where: where.auditLogs }),
      db.session.count({ where: where.sessions }),
      db.passwordResetToken.count({ where: where.resetTokens }),
      db.rateLimit.count({ where: { resetAt: { lt: now } } }),
      db.errorLog.count({ where: where.errorLogs }),
    ]);
    return { inquiries, contactMessages, emailLogs, auditLogs, sessions, resetTokens, rateLimits, errorLogs };
  }

  const rateBefore = await db.rateLimit.count({ where: { resetAt: { lt: now } } });
  const res = {
    inquiries: (await db.inquiry.deleteMany({ where: where.inquiries })).count,
    contactMessages: (await db.contactMessage.deleteMany({ where: where.messages })).count,
    emailLogs: (await db.emailLog.deleteMany({ where: where.emailLogs })).count,
    auditLogs: (await db.auditLog.deleteMany({ where: where.auditLogs })).count,
    sessions: (await db.session.deleteMany({ where: where.sessions })).count,
    resetTokens: (await db.passwordResetToken.deleteMany({ where: where.resetTokens })).count,
    rateLimits: rateBefore,
    errorLogs: (await db.errorLog.deleteMany({ where: where.errorLogs })).count,
  };
  await purgeExpiredRateLimits();
  return res;
}

export const totalOf = (r: CleanupReport) => Object.values(r).reduce((a, b) => a + b, 0);
