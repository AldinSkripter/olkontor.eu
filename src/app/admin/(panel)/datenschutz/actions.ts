'use server';

import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/auth/session';
import { audit } from '@/lib/audit';
import { getClientIp } from '@/lib/request';
import { rateLimit } from '@/lib/rate-limit';
import { runCleanup, totalOf } from '@/lib/services/privacy';

/** Führt die Bereinigung gemäß den Aufbewahrungsfristen aus (nach Bestätigung im Dialog). */
export async function runCleanupAction() {
  const user = await requireAdmin();
  if (!(await rateLimit(`cleanup:${user.id}`, 5, 600)).ok) redirect(`/admin/datenschutz?fehler=${encodeURIComponent('Zu viele Ausführungen. Bitte kurz warten.')}`);
  const report = await runCleanup({ dryRun: false });
  await audit({ action: 'privacy.cleanup', userId: user.id, userEmail: user.email, meta: { ...report, trigger: 'manual' }, ip: await getClientIp() });
  redirect(`/admin/datenschutz?ok=${encodeURIComponent(`Bereinigung abgeschlossen: ${totalOf(report)} Datensätze entfernt.`)}`);
}
