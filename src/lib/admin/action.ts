import 'server-only';
import { z } from 'zod';
import { requireAdmin, requireUser, type SessionUser } from '@/lib/auth/session';
import { audit } from '@/lib/audit';
import { getClientIp } from '@/lib/request';
import { logError } from '@/lib/log';
import { flattenZodErrors } from '@/lib/validation/common';
import type { ActionState } from './form';

type Ctx = { user: SessionUser; ip: string; log: (action: string, entityType?: string, entityId?: string, meta?: Record<string, unknown>) => Promise<void> };

/**
 * Baut eine Server Action mit Autorisierung (immer serverseitig), Zod-Validierung, Fehlerbehandlung und Audit-Hilfe.
 * `role: 'admin'` beschränkt auf Administratoren, sonst reicht jeder angemeldete Benutzer.
 *
 *   export const saveX = defineAction({ schema, role: 'admin' }, async (input, ctx) => { … return { message: 'Gespeichert.' }; });
 */
export function defineAction<S extends z.ZodType>(
  opts: { schema: S; role?: 'admin' | 'user' },
  handler: (input: z.output<S>, ctx: Ctx, formData: FormData) => Promise<Partial<ActionState> | void>,
) {
  return async (_prev: ActionState, formData: FormData): Promise<ActionState> => {
    const user = opts.role === 'admin' ? await requireAdmin() : await requireUser();
    const raw = formDataToObject(formData);
    const parsed = opts.schema.safeParse(raw);
    if (!parsed.success) {
      return { ok: false, error: 'Bitte prüfen Sie Ihre Eingaben.', fieldErrors: flattenZodErrors(parsed.error) };
    }
    const ip = await getClientIp();
    const ctx: Ctx = {
      user,
      ip,
      log: (action, entityType, entityId, meta) =>
        audit({ action, userId: user.id, userEmail: user.email, entityType, entityId, meta, ip }),
    };
    try {
      const res = await handler(parsed.data, ctx, formData);
      return { ok: true, ...(res ?? {}) };
    } catch (e) {
      if (isRedirect(e)) throw e;
      if (e instanceof UserError) return { ok: false, error: e.message, fieldErrors: e.fieldErrors };
      await logError('action', e, { user: user.email });
      return { ok: false, error: 'Die Aktion konnte nicht ausgeführt werden. Details stehen im Fehlerprotokoll.' };
    }
  };
}

/** Erwarteter Fehler mit verständlicher Meldung für Benutzer */
export class UserError extends Error {
  constructor(
    message: string,
    public fieldErrors?: Record<string, string>,
  ) {
    super(message);
  }
}

function isRedirect(e: unknown) {
  return typeof e === 'object' && e !== null && 'digest' in e && String((e as { digest: unknown }).digest).startsWith('NEXT_REDIRECT');
}

/** FormData → Objekt. Mehrfachwerte (z. B. Checkbox-Gruppen) werden zu Arrays; leere Strings bleiben erhalten. */
export function formDataToObject(fd: FormData): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of new Set(fd.keys())) {
    if (key.startsWith('$ACTION')) continue;
    const all = fd.getAll(key).filter((v) => typeof v === 'string') as string[];
    out[key] = key.endsWith('[]') ? all : all.length > 1 ? all : all[0];
  }
  // Schlüssel mit "[]" ohne Klammern bereitstellen
  for (const k of Object.keys(out)) {
    if (k.endsWith('[]')) {
      out[k.slice(0, -2)] = out[k];
      delete out[k];
    }
  }
  return out;
}

/** Hilfsschemas für Formulare */
export const fz = {
  str: (max = 200) => z.string().trim().max(max),
  req: (label: string, max = 200) => z.string().trim().min(1, `${label} ist erforderlich.`).max(max),
  optStr: (max = 2000) =>
    z
      .string()
      .trim()
      .max(max)
      .optional()
      .transform((v) => (v ? v : undefined)),
  int: (min = 0, max = 10_000_000) =>
    z
      .string()
      .trim()
      .transform((v) => (v === '' ? undefined : Number(v.replace(',', '.'))))
      .pipe(z.number().int('Bitte eine ganze Zahl eingeben.').min(min).max(max).optional()),
  num: (min = 0, max = 1e9) =>
    z
      .string()
      .trim()
      .transform((v) => (v === '' ? undefined : Number(v.replace(',', '.'))))
      .pipe(z.number().min(min).max(max).optional()),
  bool: z
    .union([z.literal('on'), z.literal('true'), z.literal('false'), z.literal('')])
    .optional()
    .transform((v) => v === 'on' || v === 'true'),
  date: z
    .string()
    .trim()
    .transform((v) => (v === '' ? undefined : new Date(v)))
    .pipe(z.date().optional()),
};
