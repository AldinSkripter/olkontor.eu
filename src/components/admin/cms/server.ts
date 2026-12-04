import 'server-only';
import { redirect } from 'next/navigation';
import { requireAdmin, requireUser, type SessionUser } from '@/lib/auth/session';
import { audit } from '@/lib/audit';
import { getClientIp } from '@/lib/request';
import { logError } from '@/lib/log';
import { UserError } from '@/lib/admin/action';

export type PlainCtx = { user: SessionUser; log: (action: string, entityType?: string, entityId?: string, meta?: Record<string, unknown>) => Promise<void> };

/**
 * Für einfache Aktionen ohne Formularzustand (Löschen, Verschieben, Umschalten):
 * autorisiert serverseitig, führt aus und leitet mit Hinweis (?ok=…/?fehler=…) zurück.
 * `back` ist ein fester interner Pfad (nie Nutzereingabe).
 */
export async function runPlain(role: 'admin' | 'user', back: string, fn: (ctx: PlainCtx) => Promise<string | void>): Promise<never> {
  const user = role === 'admin' ? await requireAdmin() : await requireUser();
  const ip = await getClientIp();
  const ctx: PlainCtx = { user, log: (action, entityType, entityId, meta) => audit({ action, userId: user.id, userEmail: user.email, entityType, entityId, meta, ip }) };
  let param: [string, string] = ['ok', 'Gespeichert.'];
  try {
    const msg = await fn(ctx);
    if (msg) param = ['ok', msg];
  } catch (e) {
    if (e instanceof UserError) param = ['fehler', e.message];
    else {
      await logError('cms.action', e, { user: user.email });
      param = ['fehler', 'Die Aktion konnte nicht ausgeführt werden.'];
    }
  }
  const sep = back.includes('?') ? '&' : '?';
  redirect(`${back}${sep}${param[0]}=${encodeURIComponent(param[1])}`);
}

/** Sortierreihenfolge nach oben/unten tauschen und danach lückenlos neu durchnummerieren. */
export function reorder<T extends { id: string }>(list: T[], id: string, dir: 'up' | 'down'): T[] {
  const i = list.findIndex((x) => x.id === id);
  const j = dir === 'up' ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}
