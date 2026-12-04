/**
 * Entwicklungshilfe: entfernt Test-/Beispieldaten aus der LOKALEN Entwicklungsdatenbank
 * (Anfragen, Kunden, Nachrichten, Protokolle, Sitzungen …). Stammdaten und Einstellungen bleiben.
 * Niemals gegen eine Produktionsdatenbank ausführen.
 */
import { createScriptClient } from '../lib/prisma';

const db = createScriptClient();
async function main() {
  if (process.env.NODE_ENV === 'production') throw new Error('Abbruch: NODE_ENV=production.');
  await db.$transaction([
    db.communication.deleteMany(), db.customerNote.deleteMany(), db.offer.deleteMany(), db.pickup.deleteMany(),
    db.inquiry.deleteMany(), db.contactMessage.deleteMany(), db.customer.deleteMany(), db.emailLog.deleteMany(),
    db.auditLog.deleteMany(), db.errorLog.deleteMany(), db.conversionEvent.deleteMany(), db.rateLimit.deleteMany(),
    db.session.deleteMany(), db.passwordResetToken.deleteMany(), db.counter.deleteMany(),
  ]);
  await db.setting.deleteMany({ where: { key: { in: ['maintenance.enabled', 'marketing.gtmId', 'marketing.enabled', 'smtp.host', 'smtp.fromAddress', 'smtp.password', 'smtp.user', 'smtp.adminRecipient', 'company.email'] } } });
  console.log('Testdaten entfernt.');
}
main().finally(() => db.$disconnect());
