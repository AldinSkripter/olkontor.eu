import 'server-only';
import { TRADE_CATEGORIES, TRADE_DIRECTIONS, isTradeCategory } from '@/lib/trade';
import { db } from '@/lib/db';
import { nextCustomerNumber, nextInquiryNumber, nextMessageNumber } from '@/lib/numbers';
import { ipHash } from '@/lib/request';
import type { InquiryInput, ContactInput } from '@/lib/validation/public-forms';
import { classifySource } from './source';
import { BUSINESS_TYPE_LABEL, CONTAINER_LABEL, MONTHLY_VOLUME_LABEL, PICKUP_PREFERENCE_LABEL } from '@/lib/labels';
import type { BusinessType, ContainerAvailability, MonthlyVolume, PickupPreference } from '@/generated/prisma/enums';
import type { Inquiry, ContactMessage } from '@/generated/prisma/client';
import { getAdminRecipient, sendEmail } from '@/lib/email/send';
import { getCompany } from '@/lib/settings';
import { logError } from '@/lib/log';

const DUPLICATE_WINDOW_MS = 10 * 60 * 1000;

export type SubmitContext = { ip: string; ownHost: string };

export async function submitInquiry(input: InquiryInput, ctx: SubmitContext) {
  const email = input.email.toLowerCase();

  // Schutz vor Mehrfachsendung: gleiche Firma + E-Mail innerhalb weniger Minuten
  const dup = await db.inquiry.findFirst({
    where: {
      email,
      companyName: { equals: input.companyName, mode: 'insensitive' },
      createdAt: { gt: new Date(Date.now() - DUPLICATE_WINDOW_MS) },
    },
    orderBy: { createdAt: 'desc' },
  });
  if (dup) return { id: dup.id, requestNumber: dup.requestNumber, duplicate: true };

  const src = classifySource({ utm: input.utm, referrer: input.referrer, ownHost: ctx.ownHost });
  const businessType = input.businessType as BusinessType;
  const monthlyVolume = input.monthlyVolume as MonthlyVolume;
  const hasContainer = input.hasContainer as ContainerAvailability;
  const pickupPreference = input.pickupPreference as PickupPreference;

  // Bestehenden Kunden zuordnen (gleiche E-Mail, nicht anonymisiert) oder neuen anlegen
  let customer = await db.customer.findFirst({ where: { email: { equals: email, mode: 'insensitive' }, anonymizedAt: null } });
  if (!customer) {
    customer = await db.customer.create({
      data: {
        customerNumber: await nextCustomerNumber(),
        companyName: input.companyName,
        businessType,
        contactPerson: input.contactPerson,
        phone: input.phone,
        email,
        street: input.street,
        postalCode: input.postalCode,
        city: input.city,
        estimatedVolume: monthlyVolume,
        hasContainer,
        pickupFrequency: pickupPreference,
        status: 'NEU',
        sourceCategory: src.category,
      },
    });
  }

  const inquiry = await db.inquiry.create({
    data: {
      requestNumber: await nextInquiryNumber(),
      customerId: customer.id,
      companyName: input.companyName,
      businessType,
      contactPerson: input.contactPerson,
      phone: input.phone,
      email,
      postalCode: input.postalCode,
      city: input.city,
      street: input.street,
      oilType: input.oilType,
      monthlyVolume,
      hasContainer,
      pickupPreference,
      message: input.message,
      sourceCategory: src.category,
      utmSource: input.utm?.source,
      utmMedium: input.utm?.medium,
      utmCampaign: input.utm?.campaign,
      utmTerm: input.utm?.term,
      utmContent: input.utm?.content,
      referrerHost: src.referrerHost,
      landingPath: input.landingPath,
      privacyAcceptedAt: new Date(),
      ipHash: ipHash(ctx.ip),
    },
  });
  await db.conversionEvent.create({ data: { type: 'form_submit', path: input.landingPath, source: src.category } }).catch(() => undefined);
  return { id: inquiry.id, requestNumber: inquiry.requestNumber, duplicate: false };
}

export function inquirySummary(i: Inquiry): [string, string][] {
  const rows: [string, string][] = [
    ['Anfragenummer', i.requestNumber],
    ['Betrieb', i.companyName],
    ['Art des Betriebs', BUSINESS_TYPE_LABEL[i.businessType]],
    ['Ansprechpartner', i.contactPerson],
    ['Telefon', i.phone],
    ['E-Mail', i.email],
    ['Adresse', `${i.street}, ${i.postalCode} ${i.city}`],
    ['Art des Speiseöls', i.oilType],
    ['Geschätzte Monatsmenge', MONTHLY_VOLUME_LABEL[i.monthlyVolume]],
    ['Sammelbehälter vorhanden', CONTAINER_LABEL[i.hasContainer]],
    ['Gewünschte Abholung', PICKUP_PREFERENCE_LABEL[i.pickupPreference]],
  ];
  if (i.message) rows.push(['Nachricht', i.message]);
  return rows;
}

/** Versendet Benachrichtigung (Admin) und Bestätigung (Kunde); schreibt den Status an die Anfrage. Wirft nie. */
export async function notifyInquiry(inquiryId: string) {
  try {
    const i = await db.inquiry.findUnique({ where: { id: inquiryId } });
    if (!i) return;
    const company = await getCompany();
    const summary = inquirySummary(i);
    const adminTo = await getAdminRecipient();
    const adminLink = company.siteUrl ? `${company.siteUrl}/admin/anfragen/${i.id}` : '';

    const adminRes = adminTo
      ? await sendEmail({
          template: 'inquiry_admin',
          to: adminTo,
          replyTo: i.email,
          summary,
          vars: { betrieb: i.companyName, name: i.contactPerson, anfragenummer: i.requestNumber, admin_link: adminLink || undefined },
          related: { type: 'inquiry', id: i.id },
        })
      : { ok: false };
    const custRes = await sendEmail({
      template: 'inquiry_received',
      to: i.email,
      summary,
      vars: { betrieb: i.companyName, name: i.contactPerson, anfragenummer: i.requestNumber },
      related: { type: 'inquiry', id: i.id },
      limitPerRecipient: { max: 3, windowSec: 3600 },
    });
    await db.inquiry.update({
      where: { id: i.id },
      data: { adminMailStatus: adminRes.ok ? 'SENT' : 'FAILED', customerMailStatus: custRes.ok ? 'SENT' : 'FAILED' },
    });
  } catch (e) {
    await logError('notifyInquiry', e, { inquiryId });
  }
}

export async function submitContact(input: ContactInput, ctx: SubmitContext) {
  const email = input.email.toLowerCase();
  let subject = input.subject;
  let message = input.message;
  if (input.trade && isTradeCategory(input.trade.category)) {
    const { direction, category, listingId } = input.trade;
    const listing = listingId && direction === 'buy'
      ? await db.tradeListing.findFirst({ where: { id: listingId, published: true }, select: { title: true, category: true } })
      : null;
    const actualCategory = isTradeCategory(listing?.category) ? listing.category : category;
    subject = `Fahrzeughandel · ${TRADE_DIRECTIONS[direction]} · ${TRADE_CATEGORIES[actualCategory]}`;
    if (listing) message = `Inserat: ${listing.title} (${listingId})\n\n${message}`;
    else if (listingId && direction === 'buy') message = `Inserat nicht mehr verfügbar (${listingId})\n\n${message}`;
  }
  const dup = await db.contactMessage.findFirst({
    where: { email, ...(input.trade && { subject }), message, createdAt: { gt: new Date(Date.now() - DUPLICATE_WINDOW_MS) } },
  });
  if (dup) return { id: dup.id, messageNumber: dup.messageNumber, duplicate: true };
  const existing = await db.customer.findFirst({ where: { email: { equals: email, mode: 'insensitive' }, anonymizedAt: null }, select: { id: true } });
  const msg = await db.contactMessage.create({
    data: {
      messageNumber: await nextMessageNumber(),
      customerId: existing?.id,
      name: input.name,
      email,
      phone: input.phone,
      subject,
      message,
      privacyAcceptedAt: new Date(),
      ipHash: ipHash(ctx.ip),
    },
  });
  return { id: msg.id, messageNumber: msg.messageNumber, duplicate: false };
}

export async function notifyContact(messageId: string) {
  try {
    const m = await db.contactMessage.findUnique({ where: { id: messageId } });
    if (!m) return;
    const company = await getCompany();
    const summary: [string, string][] = [
      ['Nummer', m.messageNumber],
      ['Name', m.name],
      ['E-Mail', m.email],
      ...(m.phone ? ([['Telefon', m.phone]] as [string, string][]) : []),
      ...(m.subject ? ([['Betreff', m.subject]] as [string, string][]) : []),
      ['Nachricht', m.message],
    ];
    const adminTo = await getAdminRecipient();
    const adminRes = adminTo
      ? await sendEmail({
          template: 'contact_admin',
          to: adminTo,
          replyTo: m.email,
          summary,
          vars: { absender: m.name, nachricht: m.message, admin_link: company.siteUrl ? `${company.siteUrl}/admin/nachrichten/${m.id}` : undefined },
          related: { type: 'message', id: m.id },
        })
      : { ok: false };
    const custRes = await sendEmail({
      template: 'contact_received',
      to: m.email,
      vars: { name: m.name, nachricht: m.message },
      related: { type: 'message', id: m.id },
      limitPerRecipient: { max: 3, windowSec: 3600 },
    });
    await db.contactMessage.update({
      where: { id: m.id },
      data: { adminMailStatus: adminRes.ok ? 'SENT' : 'FAILED', customerMailStatus: custRes.ok ? 'SENT' : 'FAILED' },
    });
  } catch (e) {
    await logError('notifyContact', e, { messageId });
  }
}

export type { ContactMessage };
