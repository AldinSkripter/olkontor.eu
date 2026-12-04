/**
 * Setzt das Passwort eines Administrators neu und gibt das neue Passwort EINMAL aus.
 * Aufruf (auf dem Server): bash deploy/admin-passwort.sh [E-Mail]
 * Ohne E-Mail wird der erste Administrator verwendet. Alle Sitzungen und gesperrte Zustände werden zurückgesetzt.
 */
import { randomBytes } from 'node:crypto';
import { createScriptClient } from './lib/prisma';
import { hashPassword } from '../src/lib/auth/hash';

const db = createScriptClient();

function generate(): string {
  // Ohne verwechselbare Zeichen (0/O, 1/l/I), damit das Passwort auch abgetippt werden kann.
  // 16 Zeichen in vier Blöcken + Pflichtzeichen: erfüllt die Passwortregeln (≥ 12 Zeichen, mehrere Zeichenarten).
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const bytes = randomBytes(16);
  const chars = Array.from(bytes, (b) => alphabet[b % alphabet.length]);
  const blocks = [0, 4, 8, 12].map((i) => chars.slice(i, i + 4).join(''));
  return `${blocks.join('')}-Ak7!`;
}

async function main() {
  const email = (process.argv[2] ?? '').trim().toLowerCase();
  const user = email
    ? await db.user.findUnique({ where: { email } })
    : await db.user.findFirst({ where: { role: 'ADMIN' }, orderBy: { createdAt: 'asc' } });
  if (!user) throw new Error(email ? `Kein Benutzer mit der E-Mail ${email} gefunden.` : 'Es existiert noch kein Administrator.');
  const password = generate();
  await db.$transaction([
    db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(password), failedAttempts: 0, lockedUntil: null, active: true } }),
    db.session.deleteMany({ where: { userId: user.id } }),
    db.auditLog.create({ data: { action: 'password.reset_cli', userId: user.id, userEmail: user.email } }),
  ]);
  console.log('');
  console.log('  Neues Passwort gesetzt');
  console.log(`  E-Mail  : ${user.email}`);
  console.log(`  Passwort: ${password}`);
  console.log('  Bitte nach der Anmeldung im Admin unter „Sicherheit“ ein eigenes Passwort festlegen.');
  console.log('');
}
main()
  .catch((e) => {
    console.error('Fehler:', e instanceof Error ? e.message : e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
