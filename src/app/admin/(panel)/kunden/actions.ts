'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { db } from '@/lib/db';
import { requireAdmin, requireUser } from '@/lib/auth/session';
import { audit } from '@/lib/audit';
import { getClientIp } from '@/lib/request';
import { defineAction, fz, UserError } from '@/lib/admin/action';
import type { ActionState } from '@/lib/admin/form';
import { optionalEmail, optionalPhone, optionalPostalCode } from '@/lib/validation/common';
import {
  BUSINESS_TYPE_LABEL,
  COMMUNICATION_TYPE_LABEL,
  CONTAINER_LABEL,
  CUSTOMER_STATUS_LABEL,
  MONTHLY_VOLUME_LABEL,
  PICKUP_PREFERENCE_LABEL,
  SOURCE_LABEL,
} from '@/lib/labels';
import type {
  BusinessType,
  CommunicationType,
  ContainerAvailability,
  CustomerStatus,
  MonthlyVolume,
  PickupPreference,
  SourceCategory,
} from '@/generated/prisma/enums';
import { createCustomerRecord, eraseCustomer, existingDupKeys, importCustomers } from '@/lib/services/crm';
import { CSV_MAX_BYTES, confirmedRowsSchema, detectDuplicates, parseCsv, validateCustomerRows, volumeFromLiters } from '@/lib/services/csv';
import { fromInputDate, fromInputDateTime } from '@/components/admin/crm/format';

const keys = <T extends string>(o: Record<T, unknown>) => Object.keys(o) as [T, ...T[]];

const customerSchema = z.object({
  id: z.string().optional(),
  companyName: z.string().trim().min(1, 'Firmenname ist erforderlich.').max(120),
  businessType: z.enum(keys<BusinessType>(BUSINESS_TYPE_LABEL), { error: 'Bitte Betriebsart wählen.' }),
  contactPerson: fz.optStr(100),
  phone: optionalPhone,
  email: optionalEmail,
  street: fz.optStr(120),
  postalCode: optionalPostalCode,
  city: fz.optStr(80),
  estimatedLiters: fz.int(0, 10_000_000),
  estimatedVolume: z.enum(keys<MonthlyVolume>(MONTHLY_VOLUME_LABEL)),
  hasContainer: z.enum(keys<ContainerAvailability>(CONTAINER_LABEL)),
  containerCount: fz.int(0, 10_000),
  pickupFrequency: z.enum(keys<PickupPreference>(PICKUP_PREFERENCE_LABEL)),
  agreedTerms: fz.optStr(2000),
  internalNotes: fz.optStr(4000),
  status: z.enum(keys<CustomerStatus>(CUSTOMER_STATUS_LABEL)),
  sourceCategory: z.enum(keys<SourceCategory>(SOURCE_LABEL)),
  allowedChannels: z.array(z.enum(['TELEFON', 'EMAIL', 'PERSOENLICH'])).optional().default([]),
  channelNote: fz.optStr(500),
  lastContactAt: fz.str(10),
  nextContactAt: fz.str(10),
});

function toData(i: z.output<typeof customerSchema>) {
  const volume = i.estimatedVolume === 'UNBEKANNT' && i.estimatedLiters !== undefined ? volumeFromLiters(i.estimatedLiters) : i.estimatedVolume;
  return {
    companyName: i.companyName,
    businessType: i.businessType,
    contactPerson: i.contactPerson ?? null,
    phone: i.phone ?? null,
    email: i.email ?? null,
    street: i.street ?? null,
    postalCode: i.postalCode ?? null,
    city: i.city ?? null,
    estimatedLiters: i.estimatedLiters ?? null,
    estimatedVolume: volume,
    hasContainer: i.hasContainer,
    containerCount: i.containerCount ?? null,
    pickupFrequency: i.pickupFrequency,
    agreedTerms: i.agreedTerms ?? null,
    internalNotes: i.internalNotes ?? null,
    status: i.status,
    sourceCategory: i.sourceCategory,
    allowedChannels: i.allowedChannels as CommunicationType[],
    channelNote: i.channelNote ?? null,
    lastContactAt: fromInputDate(i.lastContactAt) ?? null,
    nextContactAt: fromInputDate(i.nextContactAt) ?? null,
  };
}

async function warnDuplicate(email: string | null, exceptId?: string) {
  if (!email) return;
  const dup = await db.customer.findFirst({ where: { email: { equals: email, mode: 'insensitive' }, anonymizedAt: null, ...(exceptId ? { NOT: { id: exceptId } } : {}) }, select: { customerNumber: true, companyName: true } });
  if (dup) throw new UserError(`Ein Kunde mit dieser E-Mail-Adresse existiert bereits: ${dup.customerNumber} · ${dup.companyName}.`, { email: 'E-Mail-Adresse bereits vergeben.' });
}

export const createCustomerAction = defineAction({ schema: customerSchema }, async (input, ctx) => {
  const data = toData(input);
  await warnDuplicate(data.email);
  const c = await createCustomerRecord(data);
  await ctx.log('customer.created', 'customer', c.id, { customerNumber: c.customerNumber });
  revalidatePath('/admin/kunden');
  revalidatePath('/admin');
  redirect(`/admin/kunden/${c.id}?ok=${encodeURIComponent(`Kunde ${c.customerNumber} wurde angelegt.`)}`);
});

export const updateCustomerAction = defineAction({ schema: customerSchema }, async (input, ctx) => {
  if (!input.id) throw new UserError('Kunde nicht gefunden.');
  const existing = await db.customer.findUnique({ where: { id: input.id }, select: { id: true, anonymizedAt: true } });
  if (!existing) throw new UserError('Kunde nicht gefunden.');
  if (existing.anonymizedAt) throw new UserError('Anonymisierte Kunden können nicht bearbeitet werden.');
  const data = toData(input);
  await warnDuplicate(data.email, input.id);
  await db.customer.update({ where: { id: input.id }, data });
  await ctx.log('customer.updated', 'customer', input.id);
  revalidatePath(`/admin/kunden/${input.id}`);
  revalidatePath('/admin/kunden');
  return { message: 'Stammdaten gespeichert.' };
});

// ───────────── Notizen & Kommunikation ─────────────

export const addNoteAction = defineAction(
  { schema: z.object({ customerId: z.string().min(5).max(40), body: z.string().trim().min(1, 'Bitte einen Kommentar eingeben.').max(4000) }) },
  async (input, ctx) => {
    await db.customerNote.create({ data: { customerId: input.customerId, body: input.body, authorId: ctx.user.id, authorName: ctx.user.name } });
    await ctx.log('customer.note_added', 'customer', input.customerId);
    revalidatePath(`/admin/kunden/${input.customerId}`);
    return { message: 'Kommentar gespeichert.' };
  },
);

export async function deleteNoteAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get('id') ?? '');
  const note = await db.customerNote.findUnique({ where: { id } });
  if (!note) return;
  // Autoren dürfen eigene Kommentare löschen, Administratoren alle
  if (note.authorId !== user.id && user.role !== 'ADMIN') return;
  await db.customerNote.delete({ where: { id } });
  await audit({ action: 'customer.note_deleted', userId: user.id, userEmail: user.email, entityType: 'customer', entityId: note.customerId, ip: await getClientIp() });
  revalidatePath(`/admin/kunden/${note.customerId}`);
}

export const addCommunicationAction = defineAction(
  {
    schema: z.object({
      customerId: z.string().min(5).max(40),
      type: z.enum(keys<CommunicationType>(COMMUNICATION_TYPE_LABEL)),
      direction: z.enum(['EINGEHEND', 'AUSGEHEND']),
      subject: fz.optStr(200),
      body: fz.optStr(4000),
      occurredAt: z.string().trim().min(1, 'Datum und Uhrzeit sind erforderlich.'),
      nextContactAt: fz.str(10),
    }),
  },
  async (input, ctx) => {
    const at = fromInputDateTime(input.occurredAt);
    if (!at) throw new UserError('Ungültiges Datum.', { occurredAt: 'Bitte Datum und Uhrzeit angeben.' });
    if (!input.subject && !input.body) throw new UserError('Bitte Betreff oder Notiz zum Kontakt eingeben.', { subject: 'Betreff oder Notiz erforderlich.' });
    await db.communication.create({
      data: { customerId: input.customerId, type: input.type, direction: input.direction, subject: input.subject, body: input.body, occurredAt: at, authorName: ctx.user.name },
    });
    const c = await db.customer.findUnique({ where: { id: input.customerId }, select: { lastContactAt: true } });
    const next = fromInputDate(input.nextContactAt);
    await db.customer.update({
      where: { id: input.customerId },
      data: { lastContactAt: !c?.lastContactAt || at > c.lastContactAt ? at : undefined, ...(next ? { nextContactAt: next } : {}) },
    });
    await ctx.log('customer.contact_logged', 'customer', input.customerId, { type: input.type });
    revalidatePath(`/admin/kunden/${input.customerId}`);
    return { message: 'Kontakt wurde eingetragen.' };
  },
);

// ───────────── DSGVO: Löschen / Anonymisieren ─────────────

export async function eraseCustomerAction(formData: FormData) {
  const user = await requireAdmin();
  const id = String(formData.get('id') ?? '');
  const result = await eraseCustomer(id);
  await audit({ action: `customer.gdpr_${result}`, userId: user.id, userEmail: user.email, entityType: 'customer', entityId: id, ip: await getClientIp() });
  revalidatePath('/admin/kunden');
  revalidatePath('/admin');
  if (result === 'notfound') redirect('/admin/kunden?fehler=Kunde+nicht+gefunden');
  redirect(
    `/admin/kunden?ok=${encodeURIComponent(result === 'deleted' ? 'Der Kunde und alle zugehörigen personenbezogenen Daten wurden gelöscht.' : 'Der Kunde wurde anonymisiert (Abholungen und Angebote bleiben aus Aufbewahrungsgründen ohne Personenbezug erhalten).')}`,
  );
}

// ───────────── CSV-Import ─────────────

async function readCsvFile(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buf);
  } catch {
    return new TextDecoder('windows-1252').decode(buf); // typischer Excel-Export
  }
}

export type ImportPreview = {
  rows: { line: number; data: Record<string, unknown> }[];
  errors: { line: number; message: string }[];
  duplicates: { line: number; reason: string }[];
  unknownColumns: string[];
  total: number;
};

export const importPreviewAction = defineAction({ schema: z.object({}).passthrough(), role: 'admin' }, async (_input, ctx, formData): Promise<Partial<ActionState>> => {
  const file = formData.get('file');
  if (!(file instanceof File) || file.size === 0) throw new UserError('Bitte wählen Sie eine CSV-Datei aus.');
  if (file.size > CSV_MAX_BYTES) throw new UserError('Die Datei ist größer als 2 MB.');
  if (!/\.(csv|txt)$/i.test(file.name)) throw new UserError('Bitte laden Sie eine Datei im Format .csv hoch.');
  const rows = parseCsv(await readCsvFile(file));
  const v = validateCustomerRows(rows);
  if (v.fatal) throw new UserError(v.fatal);
  const { fresh, duplicates } = detectDuplicates(v.valid, await existingDupKeys());
  await ctx.log('customer.import_preview', 'customer', undefined, { file: file.name, rows: rows.length - 1, errors: v.errors.length, duplicates: duplicates.length });
  const preview: ImportPreview = {
    rows: fresh.map((r) => ({ line: r.line, data: r.data as unknown as Record<string, unknown> })),
    errors: v.errors,
    duplicates,
    unknownColumns: v.unknownColumns,
    total: rows.length - 1,
  };
  return { message: 'Datei geprüft.', data: { preview } };
});

export const importCommitAction = defineAction({ schema: z.object({ payload: z.string().max(3_000_000) }), role: 'admin' }, async (input, ctx) => {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(input.payload);
  } catch {
    throw new UserError('Die Importdaten sind ungültig. Bitte laden Sie die Datei erneut hoch.');
  }
  const parsed = confirmedRowsSchema.safeParse(parsedJson);
  if (!parsed.success) throw new UserError('Die Importdaten sind ungültig. Bitte laden Sie die Datei erneut hoch.');
  const emailOk = (e?: string) => !e || /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[a-z]{2,}$/i.test(e);
  const rows = parsed.data.filter((r) => emailOk(r.data.email)).map((r) => ({ ...r, data: { ...r.data, email: r.data.email?.toLowerCase() } }));
  // Erneute Duplikatprüfung (Datenstand kann sich seit der Vorschau geändert haben)
  const { fresh, duplicates } = detectDuplicates(rows, await existingDupKeys());
  const created = await importCustomers(fresh);
  await ctx.log('customer.import', 'customer', undefined, { created, skippedDuplicates: duplicates.length });
  revalidatePath('/admin/kunden');
  revalidatePath('/admin');
  return {
    message: `${created} ${created === 1 ? 'Kunde wurde' : 'Kunden wurden'} importiert${duplicates.length ? `, ${duplicates.length} Duplikate übersprungen` : ''}.`,
    data: { created },
  };
});
