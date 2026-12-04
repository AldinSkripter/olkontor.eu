/**
 * Notfall-Skript für den Serverzugang: setzt die Zwei-Faktor-Authentifizierung eines Benutzers zurück
 * und/oder hebt eine Kontosperre auf. Alle Sitzungen des Benutzers werden beendet.
 *
 *   npm run admin:reset-2fa -- --email=inhaber@beispiel.de            (2FA zurücksetzen)
 *   npm run admin:reset-2fa -- --email=inhaber@beispiel.de --unlock    (nur Sperre aufheben)
 *   npm run admin:reset-2fa -- --email=inhaber@beispiel.de --all       (2FA zurücksetzen + entsperren)
 */
import { createScriptClient } from './lib/prisma';

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, ...v] = a.replace(/^--/, '').split('=');
    return [k, v.length ? v.join('=') : 'true'];
  }),
);

async function main() {
  const email = String(args.email ?? '').toLowerCase();
  if (!email) throw new Error('Bitte --email=<adresse> angeben.');
  const db = createScriptClient();
  try {
    const user = await db.user.findUnique({ where: { email } });
    if (!user) throw new Error(`Kein Benutzer mit der E-Mail-Adresse ${email} gefunden.`);
    const unlockOnly = args.unlock === 'true';
    const all = args.all === 'true';

    if (!unlockOnly || all) {
      await db.user.update({ where: { id: user.id }, data: { totpEnabled: false, totpSecretEnc: null, recoveryCodes: [] } });
      console.log('2FA wurde zurückgesetzt. Bitte nach der Anmeldung unter „Sicherheit“ neu einrichten.');
    }
    if (unlockOnly || all) {
      await db.user.update({ where: { id: user.id }, data: { failedAttempts: 0, lockedUntil: null } });
      await db.rateLimit.deleteMany({ where: { key: { startsWith: 'login:' } } });
      console.log('Kontosperre und Anmelde-Zähler wurden zurückgesetzt.');
    }
    await db.session.deleteMany({ where: { userId: user.id } });
    await db.auditLog.create({
      data: { action: 'user.recovery_cli', userId: user.id, userEmail: email, meta: { reset2fa: !unlockOnly || all, unlock: unlockOnly || all } },
    });
    console.log('Alle Sitzungen des Benutzers wurden beendet.');
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error('Fehler:', e instanceof Error ? e.message : e);
  process.exit(1);
});
