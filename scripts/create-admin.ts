/**
 * Legt den ersten (oder einen weiteren) Administrator an.
 *
 *   npm run admin:create
 *   npm run admin:create -- --email=inhaber@beispiel.de --name="Max Mustermann" [--role=ADMIN|EDITOR]
 *
 * Das Passwort wird interaktiv (verdeckt) abgefragt oder – für Automatisierung – aus ADMIN_PASSWORD gelesen.
 * Es gibt KEIN Standardpasswort.
 */
import { createInterface } from 'node:readline';
import { createScriptClient } from './lib/prisma';
import { hashPassword } from '../src/lib/auth/hash';
import { validatePasswordStrength } from '../src/lib/auth/strength';

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, ...v] = a.replace(/^--/, '').split('=');
    return [k, v.join('=')];
  }),
);

function ask(question: string, hidden = false): Promise<string> {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) {
      // Eingabe nicht anzeigen
      (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput = (s: string) => {
        if (s.includes(question)) process.stdout.write(s);
      };
    }
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write('\n');
      resolve(answer.trim());
    });
  });
}

async function main() {
  const db = createScriptClient();
  try {
    const email = (args.email || (await ask('E-Mail-Adresse: '))).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) throw new Error('Ungültige E-Mail-Adresse.');
    const name = args.name || (await ask('Name: '));
    if (!name) throw new Error('Name ist erforderlich.');
    const role = (args.role || 'ADMIN').toUpperCase();
    if (role !== 'ADMIN' && role !== 'EDITOR') throw new Error('Rolle muss ADMIN oder EDITOR sein.');

    let password = process.env.ADMIN_PASSWORD ?? '';
    if (!password) {
      password = await ask('Passwort (mind. 12 Zeichen): ', true);
      const again = await ask('Passwort wiederholen: ', true);
      if (password !== again) throw new Error('Die Passwörter stimmen nicht überein.');
    }
    const weak = validatePasswordStrength(password, [email, name]);
    if (weak) throw new Error(weak);

    const existing = await db.user.findUnique({ where: { email } });
    if (existing) throw new Error('Für diese E-Mail-Adresse existiert bereits ein Konto.');
    await db.user.create({ data: { email, name, role, passwordHash: await hashPassword(password) } });
    await db.auditLog.create({ data: { action: 'user.created_cli', userEmail: email, meta: { role } } });
    console.log(`Benutzer ${email} (${role}) wurde angelegt. Anmeldung unter /admin.`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error('Fehler:', e instanceof Error ? e.message : e);
  process.exit(1);
});
