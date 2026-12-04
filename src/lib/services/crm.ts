import 'server-only';
import { Prisma } from '@/generated/prisma/client';
import { db } from '@/lib/db';
import {
  BUSINESS_TYPE_LABEL,
  CUSTOMER_STATUS_LABEL,
  INQUIRY_STATUS_LABEL,
  MESSAGE_STATUS_LABEL,
  SOURCE_LABEL,
} from '@/lib/labels';
import type { BusinessType, CustomerStatus, InquiryStatus, MessageStatus, SourceCategory } from '@/generated/prisma/enums';
import { nextCustomerNumber } from '@/lib/numbers';
import type { ImportCustomer } from './csv';
import { fromInputDate } from '@/components/admin/crm/format';
import { fill } from '@/lib/email/render';
import { resolveTemplate } from '@/lib/email/send';
import type { EmailTemplateKey } from '@/lib/email/templates';
import { getCompany } from '@/lib/settings';
import {
  ACTIVE_STATUSES,
  countByMonth,
  cumulative,
  estimateMonthlyLiters,
  lastMonths,
  sumByMonth,
} from './dashboard';

export const PAGE_SIZE = 25;

// ───────────── Filter-Parsing (aus URL-Parametern) ─────────────

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
const pick = <T extends string>(v: string | undefined, allowed: Record<T, unknown>): T | undefined =>
  v && v in allowed ? (v as T) : undefined;

const dateStart = (v?: string) => fromInputDate(v);
const dateEnd = (v?: string) => fromInputDate(v, true);

export type ListParams = {
  q?: string;
  status?: string;
  source?: SourceCategory;
  type?: BusinessType;
  city?: string;
  from?: string;
  to?: string;
  sort: string;
  dir: 'asc' | 'desc';
  page: number;
};

export function parseListParams(sp: SP, defaultSort: string, allowedSorts: string[]): ListParams {
  const sort = one(sp.sort);
  const page = Number(one(sp.seite) ?? '1');
  return {
    q: one(sp.q)?.slice(0, 100),
    status: one(sp.status),
    source: pick(one(sp.quelle), SOURCE_LABEL),
    type: pick(one(sp.art), BUSINESS_TYPE_LABEL),
    city: one(sp.ort)?.slice(0, 80),
    from: one(sp.von),
    to: one(sp.bis),
    sort: sort && allowedSorts.includes(sort) ? sort : defaultSort,
    dir: one(sp.dir) === 'asc' ? 'asc' : 'desc',
    page: Number.isInteger(page) && page > 0 && page < 10_000 ? page : 1,
  };
}

const ci = (v: string) => ({ contains: v, mode: 'insensitive' as const });

// ───────────── Anfragen ─────────────

const INQUIRY_SORTS = ['createdAt', 'requestNumber', 'companyName', 'city', 'status'];

export function inquiryParams(sp: SP) {
  return parseListParams(sp, 'createdAt', INQUIRY_SORTS);
}

function inquiryWhere(p: ListParams): Prisma.InquiryWhereInput {
  const status = pick<InquiryStatus>(p.status, INQUIRY_STATUS_LABEL);
  const created: Prisma.DateTimeFilter = {};
  const from = dateStart(p.from);
  const to = dateEnd(p.to);
  if (from) created.gte = from;
  if (to) created.lte = to;
  return {
    ...(status ? { status } : {}),
    ...(p.source ? { sourceCategory: p.source } : {}),
    ...(p.type ? { businessType: p.type } : {}),
    ...(from || to ? { createdAt: created } : {}),
    ...(p.q
      ? {
          OR: [
            { companyName: ci(p.q) },
            { contactPerson: ci(p.q) },
            { email: ci(p.q) },
            { phone: ci(p.q) },
            { city: ci(p.q) },
            { requestNumber: ci(p.q) },
          ],
        }
      : {}),
  };
}

export async function listInquiries(p: ListParams) {
  const where = inquiryWhere(p);
  const [total, rows] = await Promise.all([
    db.inquiry.count({ where }),
    db.inquiry.findMany({ where, orderBy: { [p.sort]: p.dir }, skip: (p.page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
  ]);
  return { rows, total, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export async function getInquiry(id: string) {
  return db.inquiry.findUnique({
    where: { id },
    include: {
      customer: { select: { id: true, customerNumber: true, companyName: true, status: true } },
      offers: { select: { id: true, offerNumber: true, status: true } },
    },
  });
}

export async function emailLogsFor(relatedType: string, relatedId: string) {
  return db.emailLog.findMany({
    where: { relatedType, relatedId },
    orderBy: { createdAt: 'desc' },
    select: { id: true, template: true, subject: true, toAddress: true, status: true, error: true, createdAt: true },
    take: 20,
  });
}

// ───────────── Nachrichten ─────────────

export function messageParams(sp: SP) {
  return parseListParams(sp, 'createdAt', ['createdAt', 'messageNumber', 'name', 'status']);
}

export async function listMessages(p: ListParams) {
  const status = pick<MessageStatus>(p.status, MESSAGE_STATUS_LABEL);
  const from = dateStart(p.from);
  const to = dateEnd(p.to);
  const where: Prisma.ContactMessageWhereInput = {
    ...(status ? { status } : {}),
    ...(from || to ? { createdAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}),
    ...(p.q ? { OR: [{ name: ci(p.q) }, { email: ci(p.q) }, { subject: ci(p.q) }, { message: ci(p.q) }, { messageNumber: ci(p.q) }] } : {}),
  };
  const [total, rows] = await Promise.all([
    db.contactMessage.count({ where }),
    db.contactMessage.findMany({ where, orderBy: { [p.sort]: p.dir }, skip: (p.page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
  ]);
  return { rows, total, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export async function getMessage(id: string) {
  return db.contactMessage.findUnique({
    where: { id },
    include: { customer: { select: { id: true, customerNumber: true, companyName: true } } },
  });
}

// ───────────── Kunden ─────────────

const CUSTOMER_SORTS = ['createdAt', 'customerNumber', 'companyName', 'city', 'status', 'lastContactAt', 'nextContactAt'];

export function customerParams(sp: SP) {
  return parseListParams(sp, 'createdAt', CUSTOMER_SORTS);
}

export function customerWhere(p: ListParams): Prisma.CustomerWhereInput {
  const status = pick<CustomerStatus>(p.status, CUSTOMER_STATUS_LABEL);
  return {
    ...(status ? { status } : {}),
    ...(p.source ? { sourceCategory: p.source } : {}),
    ...(p.type ? { businessType: p.type } : {}),
    ...(p.city ? { city: ci(p.city) } : {}),
    ...(p.q
      ? {
          OR: [
            { companyName: ci(p.q) },
            { contactPerson: ci(p.q) },
            { email: ci(p.q) },
            { phone: ci(p.q) },
            { customerNumber: ci(p.q) },
            { city: ci(p.q) },
            { postalCode: { startsWith: p.q } },
          ],
        }
      : {}),
  };
}

/** Tatsächlich abgeholte Menge je Kunde (Summe abgeschlossener Abholungen) */
export async function actualLitersByCustomer(ids: string[]): Promise<Map<string, number>> {
  if (!ids.length) return new Map();
  const rows = await db.pickup.groupBy({
    by: ['customerId'],
    where: { customerId: { in: ids }, status: 'ABGESCHLOSSEN' },
    _sum: { actualLiters: true },
  });
  return new Map(rows.map((r) => [r.customerId, r._sum.actualLiters ?? 0]));
}

export async function nextPickupDates(ids: string[]): Promise<Map<string, Date>> {
  if (!ids.length) return new Map();
  const rows = await db.pickup.groupBy({
    by: ['customerId'],
    where: { customerId: { in: ids }, status: { in: ['GEPLANT', 'BESTAETIGT'] }, scheduledAt: { gte: new Date() } },
    _min: { scheduledAt: true },
  });
  return new Map(rows.filter((r) => r._min.scheduledAt).map((r) => [r.customerId, r._min.scheduledAt as Date]));
}

export async function listCustomers(p: ListParams) {
  const where = customerWhere(p);
  const [total, rows] = await Promise.all([
    db.customer.count({ where }),
    db.customer.findMany({ where, orderBy: { [p.sort]: p.dir }, skip: (p.page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
  ]);
  const ids = rows.map((r) => r.id);
  const [actual, next] = await Promise.all([actualLitersByCustomer(ids), nextPickupDates(ids)]);
  return { rows, total, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)), actual, next };
}

export async function getCustomerDetail(id: string) {
  const customer = await db.customer.findUnique({
    where: { id },
    include: {
      notes: { orderBy: { createdAt: 'desc' } },
      communications: { orderBy: { occurredAt: 'desc' } },
      inquiries: { orderBy: { createdAt: 'desc' } },
      pickups: { orderBy: { scheduledAt: 'desc' } },
      offers: { orderBy: { createdAt: 'desc' } },
      messages: { orderBy: { createdAt: 'desc' } },
    },
  });
  if (!customer) return null;
  const actualLiters = customer.pickups.filter((p) => p.status === 'ABGESCHLOSSEN').reduce((s, p) => s + (p.actualLiters ?? 0), 0);
  const nextPickup = customer.pickups
    .filter((p) => (p.status === 'GEPLANT' || p.status === 'BESTAETIGT') && p.scheduledAt >= new Date())
    .sort((a, b) => a.scheduledAt.getTime() - b.scheduledAt.getTime())[0];
  return { customer, actualLiters, nextPickupAt: nextPickup?.scheduledAt ?? null };
}

/** Darf diesem Kontakt per E-Mail geschrieben werden? (Kanal freigegeben oder bestehende Geschäftsbeziehung/Anfrage) */
export function canEmailCustomer(c: {
  email: string | null;
  allowedChannels: string[];
  status: CustomerStatus;
  _count?: { inquiries: number; offers: number; pickups: number; messages: number };
}): { ok: boolean; reason?: string } {
  if (!c.email) return { ok: false, reason: 'Für diesen Kunden ist keine E-Mail-Adresse hinterlegt.' };
  if (c.allowedChannels.includes('EMAIL')) return { ok: true };
  const n = c._count;
  const relationship =
    c.status === 'AKTIV' || c.status === 'ANGEBOT_ANGENOMMEN' || (n && (n.inquiries > 0 || n.offers > 0 || n.pickups > 0 || n.messages > 0));
  if (relationship) return { ok: true };
  return {
    ok: false,
    reason: 'E-Mail ist für diesen Kontakt nicht als Kommunikationskanal freigegeben (keine Anfrage, keine Geschäftsbeziehung). Bitte zuerst den Kanal „E-Mail“ im Profil freigeben, sofern die Kontaktaufnahme rechtlich zulässig ist.',
  };
}

export async function createCustomerRecord(data: Omit<Prisma.CustomerUncheckedCreateInput, 'customerNumber'>) {
  return db.customer.create({ data: { ...data, customerNumber: await nextCustomerNumber() } });
}

export async function importCustomers(rows: { line: number; data: ImportCustomer }[]) {
  let created = 0;
  for (const { data: d } of rows) {
    await db.customer.create({
      data: {
        customerNumber: await nextCustomerNumber(),
        companyName: d.companyName,
        businessType: d.businessType,
        contactPerson: d.contactPerson,
        phone: d.phone,
        email: d.email,
        street: d.street,
        postalCode: d.postalCode,
        city: d.city,
        estimatedLiters: d.estimatedLiters,
        estimatedVolume: d.estimatedVolume,
        hasContainer: d.hasContainer,
        containerCount: d.containerCount,
        pickupFrequency: d.pickupFrequency,
        agreedTerms: d.agreedTerms,
        internalNotes: d.internalNotes,
        status: d.status,
        sourceCategory: d.sourceCategory,
        lastContactAt: d.lastContactAt ? new Date(d.lastContactAt) : undefined,
        nextContactAt: d.nextContactAt ? new Date(d.nextContactAt) : undefined,
      },
    });
    created++;
  }
  return created;
}

export async function existingDupKeys() {
  return db.customer.findMany({ where: { anonymizedAt: null }, select: { email: true, companyName: true, postalCode: true } });
}

// ───────────── DSGVO ─────────────

/** Vollständiger Datenauszug eines Kunden (Auskunftsrecht / Datenübertragbarkeit) */
export async function exportCustomerData(id: string) {
  const c = await db.customer.findUnique({
    where: { id },
    include: { notes: true, communications: true, inquiries: true, pickups: true, offers: true, messages: true },
  });
  if (!c) return null;
  const logs = c.email
    ? await db.emailLog.findMany({
        where: { toAddress: c.email },
        select: { template: true, subject: true, toAddress: true, status: true, createdAt: true, sentAt: true },
      })
    : [];
  const { messages, inquiries, ...rest } = c;
  return {
    exportedAt: new Date().toISOString(),
    hinweis: 'Auszug personenbezogener Daten gemäß Art. 15 / 20 DSGVO. Interne IP-Hashes sind nicht enthalten.',
    kunde: rest,
    anfragen: inquiries.map(({ ipHash: _ip, ...i }) => i),
    nachrichten: messages.map(({ ipHash: _ip, ...m }) => m),
    emailProtokoll: logs,
  };
}

/**
 * Löscht einen Kunden vollständig, sofern keine Abholungen/Angebote existieren (Aufbewahrungspflichten).
 * Andernfalls: Anonymisierung – personenbezogene Felder werden ersetzt, Notizen/Kommunikation/Anfragen/Nachrichten gelöscht.
 */
export async function eraseCustomer(id: string): Promise<'deleted' | 'anonymized' | 'notfound'> {
  const c = await db.customer.findUnique({ where: { id }, include: { _count: { select: { pickups: true, offers: true } } } });
  if (!c) return 'notfound';
  const inquiryIds = (await db.inquiry.findMany({ where: { customerId: id }, select: { id: true } })).map((i) => i.id);
  const messageIds = (await db.contactMessage.findMany({ where: { customerId: id }, select: { id: true } })).map((m) => m.id);

  const ops: Prisma.PrismaPromise<unknown>[] = [
    db.emailLog.deleteMany({
      where: {
        OR: [
          ...(c.email ? [{ toAddress: c.email }] : []),
          { relatedType: 'inquiry', relatedId: { in: inquiryIds } },
          { relatedType: 'message', relatedId: { in: messageIds } },
          { relatedType: 'customer', relatedId: id },
        ],
      },
    }),
    db.inquiry.deleteMany({ where: { customerId: id } }),
    db.contactMessage.deleteMany({ where: { customerId: id } }),
  ];
  if (c._count.pickups === 0 && c._count.offers === 0) {
    ops.push(db.customer.delete({ where: { id } }));
    await db.$transaction(ops);
    return 'deleted';
  }
  ops.push(
    db.customerNote.deleteMany({ where: { customerId: id } }),
    db.communication.deleteMany({ where: { customerId: id } }),
    db.customer.update({
      where: { id },
      data: {
        companyName: `Anonymisiert (${c.customerNumber})`,
        contactPerson: null,
        phone: null,
        email: null,
        street: null,
        postalCode: null,
        city: null,
        agreedTerms: null,
        internalNotes: null,
        channelNote: null,
        allowedChannels: [],
        status: 'ARCHIVIERT',
        nextContactAt: null,
        anonymizedAt: new Date(),
      },
    }),
  );
  await db.$transaction(ops);
  return 'anonymized';
}

// ───────────── Dashboard ─────────────


export async function loadDashboard() {
  const now = new Date();
  const months = lastMonths(12, now);
  const start = new Date(now.getFullYear(), now.getMonth() - 11, 1);

  const [
    newInquiries,
    openInquiries,
    activeCustomers,
    plannedPickups,
    completedPickups,
    newMessages,
    inquiryDates,
    customerDates,
    customersBefore,
    pickupRows,
    sourceGroups,
    phoneClicks,
    formSubmits,
    statusGroups,
    activeCustomerRows,
    pipelineRows,
    pickupTotals,
    audits,
    recentInquiries,
    totalCustomers,
  ] = await Promise.all([
    db.inquiry.count({ where: { status: 'NEU' } }),
    db.inquiry.count({ where: { status: { in: ['NEU', 'IN_BEARBEITUNG', 'BEANTWORTET', 'ANGEBOT'] } } }),
    db.customer.count({ where: { status: 'AKTIV' } }),
    db.pickup.count({ where: { status: { in: ['GEPLANT', 'BESTAETIGT'] }, scheduledAt: { gte: now } } }),
    db.pickup.count({ where: { status: 'ABGESCHLOSSEN' } }),
    db.contactMessage.count({ where: { status: 'NEU' } }),
    db.inquiry.findMany({ where: { createdAt: { gte: start }, status: { not: 'SPAM' } }, select: { createdAt: true } }),
    db.customer.findMany({ where: { createdAt: { gte: start }, anonymizedAt: null }, select: { createdAt: true } }),
    db.customer.count({ where: { createdAt: { lt: start }, anonymizedAt: null } }),
    db.pickup.findMany({
      where: { status: 'ABGESCHLOSSEN', scheduledAt: { gte: start } },
      select: { actualLiters: true, scheduledAt: true, completedAt: true },
    }),
    db.inquiry.groupBy({ by: ['sourceCategory'], where: { status: { not: 'SPAM' } }, _count: { _all: true } }),
    db.conversionEvent.count({ where: { type: 'phone_click' } }),
    db.conversionEvent.count({ where: { type: 'form_submit' } }),
    db.customer.groupBy({ by: ['status'], where: { anonymizedAt: null }, _count: { _all: true } }),
    db.customer.findMany({ where: { status: { in: ACTIVE_STATUSES } }, select: { estimatedLiters: true, estimatedVolume: true } }),
    db.customer.findMany({
      where: { status: { in: ['NEU', 'IN_BEARBEITUNG', 'KONTAKTIERT', 'ANGEBOT_ERSTELLT', 'ANGEBOT_VERSENDET'] } },
      select: { estimatedLiters: true, estimatedVolume: true },
    }),
    db.pickup.aggregate({ where: { status: 'ABGESCHLOSSEN' }, _sum: { actualLiters: true } }),
    db.auditLog.findMany({
      where: { action: { notIn: ['login.success', 'login.failed', 'logout'] } },
      orderBy: { createdAt: 'desc' },
      take: 8,
    }),
    db.inquiry.findMany({ orderBy: { createdAt: 'desc' }, take: 6, select: { id: true, requestNumber: true, companyName: true, createdAt: true, status: true } }),
    db.customer.count({ where: { anonymizedAt: null } }),
  ]);

  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const pickedThisMonth = pickupRows
    .filter((p) => (p.completedAt ?? p.scheduledAt) >= monthStart)
    .reduce((s, p) => s + (p.actualLiters ?? 0), 0);

  return {
    counts: { newInquiries, openInquiries, activeCustomers, plannedPickups, completedPickups, newMessages, totalCustomers },
    months,
    inquiriesPerMonth: countByMonth(inquiryDates.map((i) => i.createdAt), months),
    customerGrowth: cumulative(countByMonth(customerDates.map((c) => c.createdAt), months), customersBefore),
    litersPerMonth: sumByMonth(
      pickupRows.map((p) => ({ date: p.completedAt ?? p.scheduledAt, value: p.actualLiters ?? 0 })),
      months,
    ),
    sources: sourceGroups.map((g) => ({ key: g.sourceCategory as SourceCategory, value: g._count._all })),
    phoneClicks,
    formSubmits,
    statuses: statusGroups.map((g) => ({ key: g.status as CustomerStatus, value: g._count._all })),
    estimatedLiters: estimateMonthlyLiters(activeCustomerRows),
    pipelineLiters: estimateMonthlyLiters(pipelineRows),
    actualLitersTotal: pickupTotals._sum.actualLiters ?? 0,
    actualLitersMonth: pickedThisMonth,
    audits,
    recentInquiries,
  };
}

// ───────────── E-Mail-Vorlagen für den Composer ─────────────


export const MANUAL_TEMPLATE_KEYS: EmailTemplateKey[] = ['reply_inquiry', 'appointment', 'pickup_reminder', 'existing_customer'];
export const PLACEHOLDER_MARK = '[bitte ergänzen]';

/** Manuelle Vorlagen mit bereits eingesetzten Platzhaltern; Unbekanntes wird als „[bitte ergänzen]“ markiert und blockiert den Versand. */
export async function composerTemplates(vars: Record<string, string | undefined>) {
  const company = await getCompany();
  const base = { firma: company.name, telefon: company.phone, email_firma: company.email || undefined, ...vars };
  const out: { key: string; name: string; subject: string; body: string }[] = [];
  for (const key of MANUAL_TEMPLATE_KEYS) {
    const t = await resolveTemplate(key);
    if (!t.enabled) continue;
    out.push({ key, name: t.def.name, subject: fill(t.subject, base, PLACEHOLDER_MARK), body: fill(t.body, base, PLACEHOLDER_MARK) });
  }
  return out;
}
