import type { OfferStatus } from '@/generated/prisma/enums';
import { addDays, dayKeyOf, parseDayKey, berlinToDate, todayKey } from './pickups-logic';

/** Reine Logik für Angebote (testbar, ohne Server-Abhängigkeiten). */

export const DEFAULT_VALIDITY_DAYS = 30;

/** Vorschlag für „Gültig bis“: Angebotsdatum + 30 Tage (Berliner Kalendertag, 12:00 Uhr) */
export function defaultValidUntil(offerDate: Date, days = DEFAULT_VALIDITY_DAYS): Date {
  const p = parseDayKey(addDays(dayKeyOf(offerDate), days))!;
  return berlinToDate(p.y, p.m, p.d, 12, 0);
}

/**
 * Anzeigestatus: Ein versendetes Angebot gilt nach Ablauf des Gültigkeitstages als „Abgelaufen“.
 * Das Angebot ist am Tag `validUntil` selbst noch gültig.
 */
export function effectiveOfferStatus(status: OfferStatus, validUntil: Date | null | undefined, now = new Date()): OfferStatus {
  if (status === 'VERSENDET' && validUntil && todayKey(now) > dayKeyOf(validUntil)) return 'ABGELAUFEN';
  return status;
}

/** Steuerhinweis ausschließlich aus den Firmeneinstellungen – nichts wird erfunden. */
export function taxNotes(c: { smallBusiness: boolean; vatId: string; taxNumber: string }): string[] {
  const out: string[] = [];
  if (c.smallBusiness) out.push('Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.');
  if (c.vatId) out.push(`USt-IdNr.: ${c.vatId}`);
  if (c.taxNumber) out.push(`Steuernummer: ${c.taxNumber}`);
  return out;
}

export const offerFileName = (offerNumber: string) => `Angebot-${offerNumber.replace(/[^A-Za-z0-9_-]/g, '_')}.pdf`;

export const EDITABLE_STATUS: OfferStatus[] = ['ENTWURF'];
