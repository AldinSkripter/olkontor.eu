// Einrichtungsassistent: prüft Umgebung, wendet Datenbank-Migrationen an, legt Standard-Stammdaten an.
//   npm run setup               (interaktiv, mit Rückfrage)
//   npm run setup -- --yes      (nicht interaktiv, z. B. für Skripte)
// Verändert keine Dateien ohne Zustimmung; APP_SECRET wird nur vorgeschlagen, nie automatisch gespeichert.
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { accessSync, constants, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { dbConnection, loadEnv, parseArgs } from './lib/pg-tools.mjs';

loadEnv();
const args = parseArgs();
let problems = 0;

const ok = (m) => console.log(`  ✔ ${m}`);
const bad = (m) => {
  problems++;
  console.log(`  ✘ ${m}`);
};

function ask(q) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((r) => rl.question(q, (a) => (rl.close(), r(a.trim()))));
}

function run(cmd, cmdArgs) {
  // Feste, vertrauenswürdige Argumente; als Zeichenkette, damit npx unter Windows (.cmd) ohne Warnung startet.
  const res = spawnSync(`${cmd} ${cmdArgs.join(' ')}`, { stdio: 'inherit', shell: true });
  return res.status === 0;
}

async function main() {
  console.log('Öl-Kontor – Einrichtung\n');
  console.log('1. Umgebung prüfen');
  const [major, minor] = process.versions.node.split('.').map(Number);
  if (major > 20 || (major === 20 && minor >= 9)) ok(`Node.js ${process.versions.node}`);
  else bad(`Node.js ${process.versions.node} ist zu alt – benötigt wird mindestens 20.9 (empfohlen: aktuelle LTS, z. B. 22).`);

  if (!existsSync('.env') && !process.env.DATABASE_URL) bad('Keine .env-Datei gefunden. Bitte .env.example nach .env kopieren und ausfüllen.');
  try {
    const c = dbConnection();
    ok(`DATABASE_URL gesetzt (Datenbank „${c.database}“ auf ${c.host}:${c.port})`);
  } catch (e) {
    bad(e.message);
  }
  const secret = process.env.APP_SECRET || '';
  if (secret.length >= 32) ok('APP_SECRET gesetzt (≥ 32 Zeichen)');
  else {
    bad('APP_SECRET fehlt oder ist zu kurz (mind. 32 Zeichen).');
    console.log(`     Vorschlag (bitte in .env bzw. Plesk eintragen):\n     APP_SECRET="${randomBytes(48).toString('base64url')}"`);
  }
  const mediaDir = path.resolve(process.env.MEDIA_DIR || './storage/media');
  try {
    mkdirSync(mediaDir, { recursive: true });
    accessSync(mediaDir, constants.W_OK);
    ok(`Medienordner beschreibbar (${mediaDir})`);
  } catch {
    bad(`Medienordner nicht beschreibbar: ${mediaDir}`);
  }

  if (problems) {
    console.log(`\n${problems} Problem(e) gefunden – bitte beheben und erneut ausführen.`);
    process.exit(1);
  }

  if (!args.yes) {
    const a = await ask('\nMigrationen anwenden und Standarddaten anlegen? [j/N] ');
    if (!/^j/i.test(a)) {
      console.log('Abgebrochen.');
      return;
    }
  }

  console.log('\n2. Datenbank-Migrationen anwenden');
  if (!run('npx', ['prisma', 'migrate', 'deploy'])) throw new Error('prisma migrate deploy ist fehlgeschlagen.');
  console.log('\n3. Standard-Stammdaten anlegen (idempotent)');
  if (!run('npx', ['tsx', 'prisma/seed.ts'])) throw new Error('Seed ist fehlgeschlagen.');

  console.log('\nFertig. Nächste Schritte:');
  console.log('  • Administrator anlegen:   npm run admin:create');
  console.log('  • Produktions-Build:       npm run build');
  console.log('  • Starten:                 npm run start:plesk   (Plesk: Startdatei server.js)');
  console.log('  • Danach im Admin unter „Einrichtung“ die offenen Angaben bestätigen.');
}

main().catch((e) => {
  console.error('\nEinrichtung fehlgeschlagen:', e.message);
  process.exit(1);
});
