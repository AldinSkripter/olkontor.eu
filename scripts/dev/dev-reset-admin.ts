/** Entwicklungshilfe: setzt in der LOKALEN Entwicklungsdatenbank genau einen Admin (E-Mail/Passwort per Umgebung). */
import { createScriptClient } from '../lib/prisma';
import { hashPassword } from '../../src/lib/auth/hash';

const db = createScriptClient();
async function main() {
  if (process.env.NODE_ENV === 'production') throw new Error('Abbruch: NODE_ENV=production.');
  const email = process.env.DEV_ADMIN_EMAIL, password = process.env.DEV_ADMIN_PASSWORD, name = process.env.DEV_ADMIN_NAME ?? 'Administrator';
  if (!email || !password) throw new Error('DEV_ADMIN_EMAIL und DEV_ADMIN_PASSWORD setzen.');
  await db.user.deleteMany();
  await db.user.create({ data: { email: email.toLowerCase(), name, role: 'ADMIN', passwordHash: await hashPassword(password) } });
  console.log('Lokaler Admin gesetzt:', email);
}
main().finally(() => db.$disconnect());
