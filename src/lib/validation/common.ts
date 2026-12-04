import { z } from 'zod';

/** Gemeinsame Validierungsbausteine (Client + Server). Alle Meldungen auf Deutsch. */

export const trimmed = (label: string, max = 200) =>
  z
    .string({ error: `${label} ist erforderlich.` })
    .trim()
    .min(1, `${label} ist erforderlich.`)
    .max(max, `${label} ist zu lang (max. ${max} Zeichen).`);

export const optionalText = (max = 2000) =>
  z
    .string()
    .trim()
    .max(max, `Der Text ist zu lang (max. ${max} Zeichen).`)
    .optional()
    .transform((v) => (v ? v : undefined));

export const emailField = z
  .string({ error: 'E-Mail-Adresse ist erforderlich.' })
  .trim()
  .toLowerCase()
  .min(1, 'E-Mail-Adresse ist erforderlich.')
  .max(254, 'E-Mail-Adresse ist zu lang.')
  .regex(/^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[a-z]{2,}$/i, 'Bitte geben Sie eine gültige E-Mail-Adresse ein.');

export const optionalEmail = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .optional()
  .transform((v) => (v ? v : undefined))
  .refine((v) => !v || /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[a-z]{2,}$/i.test(v), 'Bitte geben Sie eine gültige E-Mail-Adresse ein.');

/** Erlaubt +49 160 8140656, 0160/8140656, (07841) 12345 usw. */
export const phoneField = z
  .string({ error: 'Telefonnummer ist erforderlich.' })
  .trim()
  .min(1, 'Telefonnummer ist erforderlich.')
  .max(30, 'Telefonnummer ist zu lang.')
  .regex(/^\+?\(?[0-9][0-9\s()/.-]{4,}$/, 'Bitte geben Sie eine gültige Telefonnummer ein.')
  .refine((v) => v.replace(/\D/g, '').length >= 6 && v.replace(/\D/g, '').length <= 17, 'Bitte geben Sie eine gültige Telefonnummer ein.');

export const optionalPhone = z
  .string()
  .trim()
  .max(30)
  .optional()
  .transform((v) => (v ? v : undefined))
  .refine(
    (v) => !v || (/^\+?\(?[0-9][0-9\s()/.-]{4,}$/.test(v) && v.replace(/\D/g, '').length >= 6),
    'Bitte geben Sie eine gültige Telefonnummer ein.',
  );

export const postalCodeField = z
  .string({ error: 'Postleitzahl ist erforderlich.' })
  .trim()
  .regex(/^\d{5}$/, 'Bitte geben Sie eine fünfstellige Postleitzahl ein.');

export const optionalPostalCode = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : undefined))
  .refine((v) => !v || /^\d{5}$/.test(v), 'Bitte geben Sie eine fünfstellige Postleitzahl ein.');

/** Zeitschutz und Honeypot für öffentliche Formulare */
export const antiSpamFields = {
  website: z.string().max(0).optional(), // Honeypot – muss leer bleiben
  startedAt: z.number().int().optional(), // Zeitstempel des Formularaufrufs (ms)
  submissionId: z.string().min(8).max(64).optional(),
};

export function flattenZodErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || '_form';
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
