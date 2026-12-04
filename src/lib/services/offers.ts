import 'server-only';
import { db } from '@/lib/db';
import type { Prisma } from '@/generated/prisma/client';
import type { OfferStatus } from '@/generated/prisma/enums';
import { nextOfferNumber } from '@/lib/numbers';
import { getCompany, getDocumentReadiness, isSmtpConfigured } from '@/lib/settings';
import { sendEmail } from '@/lib/email/send';
import { UserError } from '@/lib/admin/action';
import { defaultValidUntil, effectiveOfferStatus, offerFileName } from './offers-logic';
import { formatDate } from './pickups-logic';

export type OfferInput = {
  customerId: string;
  inquiryId?: string;
  offerDate: Date;
  validUntil?: Date;
  oilType?: string;
  estimatedQuantity?: string;
  conditions?: string;
  pickupAgreement?: string;
  additionalTerms?: string;
  notes?: string;
};

export type OfferFilters = { status?: OfferStatus | 'ABGELAUFEN'; customerId?: string; from?: Date; to?: Date; q?: string; page?: number; pageSize?: number };

export async function listOffers(f: OfferFilters) {
  const page = Math.max(1, f.page ?? 1);
  const pageSize = f.pageSize ?? 25;
  const and: Prisma.OfferWhereInput[] = [];
  if (f.customerId) and.push({ customerId: f.customerId });
  if (f.status === 'ABGELAUFEN') {
    and.push({ OR: [{ status: 'ABGELAUFEN' }, { status: 'VERSENDET', validUntil: { lt: new Date() } }] });
  } else if (f.status) and.push({ status: f.status });
  if (f.from) and.push({ offerDate: { gte: f.from } });
  if (f.to) and.push({ offerDate: { lt: f.to } });
  if (f.q) {
    and.push({
      OR: [
        { offerNumber: { contains: f.q, mode: 'insensitive' } },
        { customer: { companyName: { contains: f.q, mode: 'insensitive' } } },
        { customer: { customerNumber: { contains: f.q, mode: 'insensitive' } } },
      ],
    });
  }
  const where: Prisma.OfferWhereInput = and.length ? { AND: and } : {};
  const [items, total] = await Promise.all([
    db.offer.findMany({ where, include: { customer: { select: { id: true, companyName: true, customerNumber: true } } }, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
    db.offer.count({ where }),
  ]);
  return {
    items: items.map((o) => ({ ...o, displayStatus: effectiveOfferStatus(o.status, o.validUntil) })),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getOffer(id: string) {
  const offer = await db.offer.findUnique({ where: { id }, include: { customer: true, inquiry: { select: { id: true, requestNumber: true } } } });
  if (!offer) return null;
  return { ...offer, displayStatus: effectiveOfferStatus(offer.status, offer.validUntil) };
}

/** Alle Daten für PDF und HTML-Vorschau */
export async function loadOfferDoc(id: string) {
  const offer = await getOffer(id);
  if (!offer) return null;
  const [company, readiness] = await Promise.all([getCompany(), getDocumentReadiness()]);
  return { offer, customer: offer.customer, company, readiness };
}

export async function createOffer(input: OfferInput, actor: { id: string; email: string }) {
  const customer = await db.customer.findUnique({ where: { id: input.customerId } });
  if (!customer) throw new UserError('Der gewählte Kunde existiert nicht mehr.', { customerId: 'Bitte einen Kunden wählen.' });
  const offer = await db.offer.create({
    data: {
      offerNumber: await nextOfferNumber(),
      customerId: input.customerId,
      inquiryId: input.inquiryId,
      offerDate: input.offerDate,
      validUntil: input.validUntil ?? defaultValidUntil(input.offerDate),
      oilType: input.oilType,
      estimatedQuantity: input.estimatedQuantity,
      conditions: input.conditions,
      pickupAgreement: input.pickupAgreement,
      additionalTerms: input.additionalTerms,
      notes: input.notes,
    },
  });
  if (['NEU', 'IN_BEARBEITUNG', 'KONTAKTIERT'].includes(customer.status)) {
    await db.customer.update({ where: { id: customer.id }, data: { status: 'ANGEBOT_ERSTELLT' } });
  }
  if (input.inquiryId) await db.inquiry.updateMany({ where: { id: input.inquiryId, status: { in: ['NEU', 'IN_BEARBEITUNG', 'BEANTWORTET'] } }, data: { status: 'ANGEBOT' } });
  void actor;
  return offer;
}

export async function updateOfferDraft(id: string, input: OfferInput) {
  const existing = await db.offer.findUnique({ where: { id } });
  if (!existing) throw new UserError('Angebot nicht gefunden.');
  if (existing.status !== 'ENTWURF') throw new UserError('Nur Entwürfe können bearbeitet werden. Duplizieren Sie das Angebot für Änderungen.');
  return db.offer.update({
    where: { id },
    data: {
      customerId: input.customerId,
      offerDate: input.offerDate,
      validUntil: input.validUntil ?? null,
      oilType: input.oilType ?? null,
      estimatedQuantity: input.estimatedQuantity ?? null,
      conditions: input.conditions ?? null,
      pickupAgreement: input.pickupAgreement ?? null,
      additionalTerms: input.additionalTerms ?? null,
      notes: input.notes ?? null,
    },
  });
}

export async function duplicateOffer(id: string) {
  const o = await db.offer.findUnique({ where: { id } });
  if (!o) throw new UserError('Angebot nicht gefunden.');
  const now = new Date();
  return db.offer.create({
    data: {
      offerNumber: await nextOfferNumber(),
      customerId: o.customerId,
      inquiryId: o.inquiryId,
      offerDate: now,
      validUntil: defaultValidUntil(now),
      oilType: o.oilType,
      estimatedQuantity: o.estimatedQuantity,
      conditions: o.conditions,
      pickupAgreement: o.pickupAgreement,
      additionalTerms: o.additionalTerms,
      notes: o.notes,
    },
  });
}

export async function deleteOfferDraft(id: string) {
  const o = await db.offer.findUnique({ where: { id } });
  if (!o) return;
  if (o.status !== 'ENTWURF') throw new UserError('Nur Entwürfe können gelöscht werden.');
  await db.offer.delete({ where: { id } });
}

export type ManualStatus = 'ANGENOMMEN' | 'ABGELEHNT' | 'ABGELAUFEN';

/** Manuelle Statusführung nach dem Versand (z. B. telefonische Annahme). */
export async function setOfferOutcome(id: string, status: ManualStatus) {
  const o = await db.offer.findUnique({ where: { id }, include: { customer: true } });
  if (!o) throw new UserError('Angebot nicht gefunden.');
  if (o.status === 'ENTWURF') throw new UserError('Ein Entwurf muss zuerst versendet werden.');
  const now = new Date();
  await db.offer.update({
    where: { id },
    data: {
      status,
      acceptedAt: status === 'ANGENOMMEN' ? now : null,
      declinedAt: status === 'ABGELEHNT' ? now : null,
    },
  });
  if (status === 'ANGENOMMEN') {
    await db.customer.update({ where: { id: o.customerId }, data: { status: o.customer.status === 'AKTIV' ? 'AKTIV' : 'ANGEBOT_ANGENOMMEN', lastContactAt: now } });
  }
  if (status === 'ABGELEHNT' && ['ANGEBOT_VERSENDET', 'ANGEBOT_ERSTELLT'].includes(o.customer.status)) {
    await db.customer.update({ where: { id: o.customerId }, data: { status: 'ABGELEHNT', lastContactAt: now } });
  }
}

/** Gründe, die den Versand eines Angebots verhindern (leer = versandbereit). */
export async function sendBlockers(offerId: string): Promise<string[]> {
  const offer = await db.offer.findUnique({ where: { id: offerId }, include: { customer: true } });
  const out: string[] = [];
  if (!offer) return ['Angebot nicht gefunden.'];
  const readiness = await getDocumentReadiness();
  out.push(...readiness.missing);
  if (!offer.customer.email) out.push('Beim Kunden ist keine E-Mail-Adresse hinterlegt.');
  if (!(await isSmtpConfigured()) && !readiness.missing.some((m) => m.startsWith('SMTP'))) out.push('SMTP ist nicht konfiguriert.');
  if (!offer.conditions?.trim()) out.push('Es sind noch keine Ankaufskonditionen eingetragen.');
  return out;
}

export async function sendOffer(offerId: string, actor: { id: string; name: string; email: string }) {
  const blockers = await sendBlockers(offerId);
  if (blockers.length) throw new UserError(`Versand nicht möglich: ${blockers.join(' ')}`);
  const offer = await db.offer.findUniqueOrThrow({ where: { id: offerId }, include: { customer: true } });
  if (offer.status === 'ANGENOMMEN' || offer.status === 'ABGELEHNT') throw new UserError('Dieses Angebot ist bereits abgeschlossen.');
  const res = await sendEmail({
    template: 'offer_sent',
    to: offer.customer.email!,
    vars: {
      name: offer.customer.contactPerson ?? offer.customer.companyName,
      betrieb: offer.customer.companyName,
      angebotsnummer: offer.offerNumber,
      gueltig_bis: offer.validUntil ? formatDate(offer.validUntil) : 'bis auf Weiteres',
    },
    attachments: [{ kind: 'offer-pdf', offerId: offer.id, filename: offerFileName(offer.offerNumber) }],
    related: { type: 'offer', id: offer.id },
  });
  if (!res.ok) {
    throw new UserError(`Die E-Mail konnte nicht gesendet werden (${res.error || 'SMTP-Server nicht erreichbar oder Zugangsdaten abgelehnt'}). Das Angebot bleibt unverändert; Details im E-Mail-Protokoll.`);
  }
  const now = new Date();
  await db.$transaction([
    db.offer.update({ where: { id: offer.id }, data: { status: 'VERSENDET', sentAt: now } }),
    db.customer.update({ where: { id: offer.customerId }, data: { status: offer.customer.status === 'AKTIV' ? 'AKTIV' : 'ANGEBOT_VERSENDET', lastContactAt: now } }),
    db.communication.create({
      data: {
        customerId: offer.customerId,
        type: 'EMAIL',
        direction: 'AUSGEHEND',
        subject: `Angebot ${offer.offerNumber} versendet`,
        body: `Angebot ${offer.offerNumber} per E-Mail (mit PDF) an ${offer.customer.email} gesendet.`,
        occurredAt: now,
        authorName: actor.name,
      },
    }),
    ...(offer.inquiryId ? [db.inquiry.updateMany({ where: { id: offer.inquiryId, status: { in: ['NEU', 'IN_BEARBEITUNG', 'BEANTWORTET'] } }, data: { status: 'ANGEBOT' } })] : []),
  ]);
}

export async function customerOptions() {
  const rows = await db.customer.findMany({
    where: { anonymizedAt: null, status: { not: 'ARCHIVIERT' } },
    select: { id: true, companyName: true, customerNumber: true, city: true, street: true, postalCode: true },
    orderBy: { companyName: 'asc' },
    take: 1500,
  });
  return rows.map((c) => ({
    id: c.id,
    label: `${c.companyName} (${c.customerNumber}${c.city ? `, ${c.city}` : ''})`,
    street: c.street ?? '',
    postalCode: c.postalCode ?? '',
    city: c.city ?? '',
  }));
}
