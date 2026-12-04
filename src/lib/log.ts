import 'server-only';
import { db } from './db';

/** Fehler protokollieren (Konsole + Datenbank). Wirft nie selbst. */
export async function logError(scope: string, error: unknown, meta?: Record<string, unknown>) {
  const message = error instanceof Error ? error.message : String(error);
  const stack = error instanceof Error ? error.stack : undefined;
  console.error(`[${scope}]`, message);
  try {
    await db.errorLog.create({
      data: { scope, message: message.slice(0, 2000), stack: stack?.slice(0, 6000), meta: meta as never },
    });
  } catch {
    /* Datenbank evtl. nicht erreichbar – Konsole genügt */
  }
}
