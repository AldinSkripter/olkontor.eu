import 'server-only';
import { db } from '@/lib/db';
import type { Prisma } from '@/generated/prisma/client';
import type { PickupStatus } from '@/generated/prisma/enums';
import { nextPickupNumber } from '@/lib/numbers';
import { UserError } from '@/lib/admin/action';
import { getCompany, isSmtpConfigured } from '@/lib/settings';
import { renderEmail } from '@/lib/email/render';
import { resolveTemplate, sendEmail } from '@/lib/email/send';
import type { EmailTemplateKey } from '@/lib/email/templates';
import { PICKUP_STATUS_LABEL } from '@/lib/labels';
import { calcTotal, formatDate, formatDateTime, formatLiters, sumPickups, toNumber } from './pickups-logic';

export type PickupInput = {
  customerId: string;
  street?: string;
  postalCode?: string;
  city?: string;
  scheduledAt: Date;
  estimatedLiters?: number;
  actualLiters?: number;
  containerCount?: number;
  pricePerLiter?: number;
  totalAmount?: number;
  notes?: string;
  status: PickupStatus;
};

type PickupRow = Prisma.PickupGetPayload<{ include: { customer: { select: { id: true; companyName: true; customerNumber: true; city: true; email: true; contactPerson: true } } } }>;

/** Dezimalfelder in Zahlen umwandeln (Client-tauglich) */
export function toView(p: PickupRow) {
  return {
    ...p,
    pricePerLiter: toNumber(p.pricePerLiter),
    totalAmount: toNumber(p.totalAmount),
  };
}
export type PickupView = ReturnType<typeof toView>;

const customerSelect = { id: true, companyName: true, customerNumber: true, city: true, email: true, contactPerson: true } as const;

export type PickupFilters = { q?: string; status?: PickupStatus; customerId?: string; from?: Date; to?: Date; page?: number; pageSize?: number };

function buildWhere(f: PickupFilters): Prisma.PickupWhereInput {
  const and: Prisma.PickupWhereInput[] = [];
  if (f.status) and.push({ status: f.status });
  if (f.customerId) and.push({ customerId: f.customerId });
  if (f.from) and.push({ scheduledAt: { gte: f.from } });
  if (f.to) and.push({ scheduledAt: { lt: f.to } });
  if (f.q) {
    and.push({
      OR: [
        { pickupNumber: { contains: f.q, mode: 'insensitive' } },
        { city: { contains: f.q, mode: 'insensitive' } },
        { street: { contains: f.q, mode: 'insensitive' } },
        { customer: { companyName: { contains: f.q, mode: 'insensitive' } } },
        { customer: { customerNumber: { contains: f.q, mode: 'insensitive' } } },
      ],
    });
  }
  return and.length ? { AND: and } : {};
}

export async function listPickups(f: PickupFilters, order: 'asc' | 'desc' = 'desc') {
  const page = Math.max(1, f.page ?? 1);
  const pageSize = f.pageSize ?? 25;
  const where = buildWhere(f);
  const [rows, total, done] = await Promise.all([
    db.pickup.findMany({ where, include: { customer: { select: customerSelect } }, orderBy: { scheduledAt: order }, skip: (page - 1) * pageSize, take: pageSize }),
    db.pickup.count({ where }),
    // Auswertung über ALLE Treffer des Filters (nicht nur die aktuelle Seite)
    db.pickup.aggregate({ where: { AND: [where, { status: 'ABGESCHLOSSEN' }] }, _sum: { actualLiters: true, totalAmount: true }, _count: true }),
  ]);
  return {
    items: rows.map(toView),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / pageSize)),
    totals: { completed: done._count, actualLiters: done._sum.actualLiters ?? 0, amount: toNumber(done._sum.totalAmount) ?? 0 },
  };
}

/** Alle Treffer ohne Pagination (Export, Kalender) – begrenzt auf 5000 Zeilen */
export async function allPickups(f: PickupFilters) {
  const rows = await db.pickup.findMany({ where: buildWhere(f), include: { customer: { select: customerSelect } }, orderBy: { scheduledAt: 'asc' }, take: 5000 });
  return rows.map(toView);
}

export async function getPickup(id: string) {
  const p = await db.pickup.findUnique({ where: { id }, include: { customer: true } });
  if (!p) return null;
  return { ...p, pricePerLiter: toNumber(p.pricePerLiter), totalAmount: toNumber(p.totalAmount) };
}

export async function customerHistory(customerId: string) {
  const rows = await db.pickup.findMany({ where: { customerId }, include: { customer: { select: customerSelect } }, orderBy: { scheduledAt: 'desc' }, take: 500 });
  const items = rows.map(toView);
  return { items, summary: sumPickups(items) };
}

async function applyCompletion(customerId: string, completedAt: Date) {
  const c = await db.customer.findUnique({ where: { id: customerId }, select: { status: true } });
  if (!c) return;
  await db.customer.update({
    where: { id: customerId },
    data: { lastContactAt: completedAt, ...(c.status === 'ARCHIVIERT' ? {} : { status: 'AKTIV' }) },
  });
}

function normalize(input: PickupInput) {
  if (input.status === 'ABGESCHLOSSEN' && (input.actualLiters === undefined || input.actualLiters <= 0)) {
    throw new UserError('Für abgeschlossene Abholungen bitte die tatsächliche Menge angeben.', { actualLiters: 'Tatsächliche Menge ist für den Abschluss erforderlich.' });
  }
  let total = input.totalAmount;
  if (total === undefined && input.status === 'ABGESCHLOSSEN') total = calcTotal(input.actualLiters, input.pricePerLiter);
  return { ...input, totalAmount: total };
}

export async function createPickup(input: PickupInput) {
  const data = normalize(input);
  const customer = await db.customer.findUnique({ where: { id: data.customerId } });
  if (!customer) throw new UserError('Der gewählte Kunde existiert nicht mehr.', { customerId: 'Bitte einen Kunden wählen.' });
  const completedAt = data.status === 'ABGESCHLOSSEN' ? new Date() : null;
  const p = await db.pickup.create({
    data: {
      pickupNumber: await nextPickupNumber(),
      customerId: data.customerId,
      street: data.street ?? customer.street,
      postalCode: data.postalCode ?? customer.postalCode,
      city: data.city ?? customer.city,
      scheduledAt: data.scheduledAt,
      estimatedLiters: data.estimatedLiters,
      actualLiters: data.actualLiters,
      containerCount: data.containerCount,
      pricePerLiter: data.pricePerLiter,
      totalAmount: data.totalAmount,
      notes: data.notes,
      status: data.status,
      completedAt,
    },
  });
  if (completedAt) await applyCompletion(data.customerId, completedAt);
  return p;
}

export async function updatePickup(id: string, input: PickupInput) {
  const before = await db.pickup.findUnique({ where: { id } });
  if (!before) throw new UserError('Abholung nicht gefunden.');
  const data = normalize(input);
  if (data.status === 'VERSCHOBEN' && before.status !== 'VERSCHOBEN' && before.scheduledAt.getTime() === data.scheduledAt.getTime()) {
    throw new UserError('Bitte tragen Sie den neuen Termin ein, wenn die Abholung verschoben wird.', { scheduledAt: 'Neuer Termin erforderlich (der bisherige Termin wird in der Historie festgehalten).' });
  }
  const becameDone = data.status === 'ABGESCHLOSSEN' && before.status !== 'ABGESCHLOSSEN';
  const completedAt = data.status === 'ABGESCHLOSSEN' ? (before.completedAt ?? new Date()) : null;
  const p = await db.pickup.update({
    where: { id },
    data: {
      customerId: data.customerId,
      street: data.street ?? null,
      postalCode: data.postalCode ?? null,
      city: data.city ?? null,
      scheduledAt: data.scheduledAt,
      estimatedLiters: data.estimatedLiters ?? null,
      actualLiters: data.actualLiters ?? null,
      containerCount: data.containerCount ?? null,
      pricePerLiter: data.pricePerLiter ?? null,
      totalAmount: data.totalAmount ?? null,
      notes: data.notes ?? null,
      status: data.status,
      completedAt,
    },
  });
  if (becameDone) await applyCompletion(data.customerId, completedAt!);
  return { pickup: p, before, rescheduled: before.scheduledAt.getTime() !== data.scheduledAt.getTime(), becameDone };
}

export async function setPickupStatus(id: string, status: PickupStatus) {
  const p = await db.pickup.findUnique({ where: { id } });
  if (!p) throw new UserError('Abholung nicht gefunden.');
  if (status === 'ABGESCHLOSSEN') throw new UserError('Zum Abschließen bitte die tatsächliche Menge im Formular erfassen.');
  await db.pickup.update({ where: { id }, data: { status, completedAt: null } });
}

export async function deletePickup(id: string) {
  const p = await db.pickup.findUnique({ where: { id } });
  if (!p) return;
  if (p.status === 'ABGESCHLOSSEN') throw new UserError('Abgeschlossene Abholungen werden für die Dokumentation aufbewahrt und können nicht gelöscht werden. Stornieren Sie die Abholung stattdessen.');
  await db.pickup.delete({ where: { id } });
}

// ───────────── E-Mail an Kunden ─────────────

export type PickupMailKind = 'confirmed' | 'changed';
const KIND_TEMPLATE: Record<PickupMailKind, EmailTemplateKey> = { confirmed: 'pickup_confirmed', changed: 'pickup_changed' };

export async function pickupMailContext(id: string, kind: PickupMailKind, previousTerm?: string) {
  const p = await db.pickup.findUnique({ where: { id }, include: { customer: true } });
  if (!p) return null;
  const company = await getCompany();
  const tpl = await resolveTemplate(KIND_TEMPLATE[kind]);
  const address = [p.street, [p.postalCode, p.city].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  const amount = p.estimatedLiters ? formatLiters(p.estimatedLiters) : '';
  const summary: [string, string][] = [
    ['Abholnummer', p.pickupNumber],
    ['Termin', formatDateTime(p.scheduledAt)],
    ...(kind === 'changed' && previousTerm ? ([['Bisheriger Termin', previousTerm]] as [string, string][]) : []),
    ...(address ? ([['Abholadresse', address]] as [string, string][]) : []),
    ...(amount ? ([['Geschätzte Menge', amount]] as [string, string][]) : []),
    ...(p.containerCount ? ([['Anzahl Behälter', String(p.containerCount)]] as [string, string][]) : []),
  ];
  const vars = {
    name: p.customer.contactPerson ?? p.customer.companyName,
    betrieb: p.customer.companyName,
    termin: formatDateTime(p.scheduledAt),
    alter_termin: previousTerm,
    adresse: address,
    menge: amount,
  };
  const preview = renderEmail({ subject: tpl.subject, body: tpl.body, vars, summary, company, siteUrl: company.siteUrl || undefined });
  const blockers: string[] = [];
  if (!p.customer.email) blockers.push('Beim Kunden ist keine E-Mail-Adresse hinterlegt.');
  if (!(await isSmtpConfigured())) blockers.push('SMTP ist nicht konfiguriert (Einstellungen → E-Mail).');
  if (!tpl.enabled) blockers.push('Die E-Mail-Vorlage ist deaktiviert.');
  return { pickup: p, tpl, vars, summary, preview, blockers, template: KIND_TEMPLATE[kind] };
}

export async function sendPickupMail(
  id: string,
  kind: PickupMailKind,
  overrides: { subject?: string; body?: string; previousTerm?: string },
  actor: { name: string },
) {
  const ctx = await pickupMailContext(id, kind, overrides.previousTerm);
  if (!ctx) throw new UserError('Abholung nicht gefunden.');
  if (ctx.blockers.length) throw new UserError(ctx.blockers.join(' '));
  const res = await sendEmail({
    template: ctx.template,
    to: ctx.pickup.customer.email!,
    subject: overrides.subject?.trim() || undefined,
    body: overrides.body?.trim() || undefined,
    vars: ctx.vars,
    summary: ctx.summary,
    related: { type: 'pickup', id },
  });
  if (!res.ok) throw new UserError(`E-Mail konnte nicht gesendet werden: ${res.error || 'SMTP-Server nicht erreichbar oder Zugangsdaten abgelehnt'} (siehe E-Mail-Protokoll).`);
  await db.communication.create({
    data: {
      customerId: ctx.pickup.customerId,
      type: 'EMAIL',
      direction: 'AUSGEHEND',
      subject: kind === 'confirmed' ? `Abholtermin bestätigt (${formatDate(ctx.pickup.scheduledAt)})` : `Abholtermin geändert (${formatDate(ctx.pickup.scheduledAt)})`,
      body: `Abholung ${ctx.pickup.pickupNumber} per E-Mail an ${ctx.pickup.customer.email}.`,
      authorName: actor.name,
    },
  });
  await db.customer.update({ where: { id: ctx.pickup.customerId }, data: { lastContactAt: new Date() } });
}

/** Letzter bekannter Termin vor einer Verschiebung (aus dem Audit-Log) – Vorbelegung für „Abholtermin geändert“ */
export async function previousTermFromAudit(id: string): Promise<string | undefined> {
  const row = await db.auditLog.findFirst({ where: { entityType: 'pickup', entityId: id, action: 'pickup.rescheduled' }, orderBy: { createdAt: 'desc' } });
  const from = (row?.meta as { from?: string } | null)?.from;
  return from ? formatDateTime(new Date(from)) : undefined;
}

// ───────────── Export ─────────────

export function csvRows(items: PickupView[]): unknown[][] {
  const head = ['Abholnummer', 'Termin', 'Status', 'Kundennummer', 'Kunde', 'Straße', 'PLZ', 'Ort', 'Geschätzte Menge (l)', 'Tatsächliche Menge (l)', 'Behälter', 'Preis je Liter (EUR)', 'Gesamtsumme (EUR)', 'Abgeschlossen am', 'Notizen'];
  const num = (n: number | null | undefined) => (n === null || n === undefined ? '' : String(n).replace('.', ','));
  const rows = items.map((p) => [
    p.pickupNumber,
    formatDateTime(p.scheduledAt),
    PICKUP_STATUS_LABEL[p.status],
    p.customer.customerNumber,
    p.customer.companyName,
    p.street ?? '',
    p.postalCode ?? '',
    p.city ?? '',
    num(p.estimatedLiters),
    num(p.actualLiters),
    p.containerCount ?? '',
    num(p.pricePerLiter),
    num(p.totalAmount),
    p.completedAt ? formatDate(p.completedAt) : '',
    p.notes ?? '',
  ]);
  return [head, ...rows];
}
