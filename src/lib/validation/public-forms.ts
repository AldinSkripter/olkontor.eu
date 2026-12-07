import { z } from 'zod';
import { isTradeCategory } from '@/lib/trade';
import {
  BUSINESS_TYPES,
  CONTAINER_OPTIONS,
  MONTHLY_VOLUMES,
  PICKUP_PREFERENCES,
} from '@/lib/labels';
import { antiSpamFields, emailField, optionalPhone, optionalText, phoneField, postalCodeField, trimmed } from './common';

export const inquirySchema = z.object({
  companyName: trimmed('Name des Betriebs', 120),
  businessType: z.enum(BUSINESS_TYPES as [string, ...string[]], { error: 'Bitte wählen Sie die Art des Betriebs.' }),
  contactPerson: trimmed('Ansprechpartner', 100),
  phone: phoneField,
  email: emailField,
  postalCode: postalCodeField,
  city: trimmed('Ort', 80),
  street: trimmed('Straße und Hausnummer', 120),
  oilType: trimmed('Art des Speiseöls', 120),
  monthlyVolume: z.enum(MONTHLY_VOLUMES as [string, ...string[]], { error: 'Bitte wählen Sie die geschätzte Menge.' }),
  hasContainer: z.enum(CONTAINER_OPTIONS as [string, ...string[]], { error: 'Bitte treffen Sie eine Auswahl.' }),
  pickupPreference: z.enum(PICKUP_PREFERENCES as [string, ...string[]], { error: 'Bitte wählen Sie die gewünschte Abholung.' }),
  message: optionalText(2000),
  privacyAccepted: z.literal(true, { error: 'Bitte bestätigen Sie den Hinweis zum Datenschutz.' }),
  // Herkunft (nur aus der aktuellen URL / dem Referrer, keine Speicherung im Browser ohne Einwilligung)
  utm: z
    .object({
      source: z.string().max(100).optional(),
      medium: z.string().max(100).optional(),
      campaign: z.string().max(150).optional(),
      term: z.string().max(150).optional(),
      content: z.string().max(150).optional(),
      gclid: z.boolean().optional(),
    })
    .optional(),
  referrer: z.string().max(300).optional(),
  landingPath: z.string().max(200).optional(),
  ...antiSpamFields,
});

export type InquiryInput = z.infer<typeof inquirySchema>;

export const contactSchema = z.object({
  name: trimmed('Name', 100),
  email: emailField,
  phone: optionalPhone,
  subject: z.string().trim().max(150).optional().transform((v) => v || undefined),
  message: trimmed('Nachricht', 3000),
  trade: z.object({
    direction: z.enum(['sell', 'buy']),
    category: z.string().refine(isTradeCategory, 'Bitte wählen Sie eine Kategorie.'),
    listingId: z.cuid().optional(),
  }).optional(),
  privacyAccepted: z.literal(true, { error: 'Bitte bestätigen Sie den Hinweis zum Datenschutz.' }),
  ...antiSpamFields,
});

export type ContactInput = z.infer<typeof contactSchema>;
