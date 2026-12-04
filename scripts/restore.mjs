// Restore: stellt Datenbank und Medien aus einer mit backup.mjs erzeugten Sicherung wieder her.
//   npm run restore                              (neueste Sicherung, mit Sicherheitsabfrage)
//   npm run restore -- --set=20261204-213000     (bestimmte Sicherung)
//   npm run restore -- --set=… --yes             (ohne Rückfrage, z. B. Automatisierung)
//   npm run restore -- --dry-run                 (nur prüfen, nichts verändern)
//   npm run restore -- --no-media                (Medien nicht zurückspielen)
//   npm run restore -- --database-url=postgresql://…  (in eine andere Datenbank, z. B. zum Testen)
// ACHTUNG: überschreibt den aktuellen Datenbestand der Ziel-Datenbank.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, mkdirSync, readFileSync, readdirSync, renameSync } from 'node:fs';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { dbConnection, loadEnv, parseArgs, pgBin, runTool, stamp, tableCounts, tarArgs } from './lib/pg-tools.mjs';

loadEnv();
const args = parseArgs();

function sha256(file) {
  return new Promise((resolve, reject) => {
    const h = createHash('sha256');
    createReadStream(file).on('data', (d) => h.update(d)).on('end', () => resolve(h.digest('hex'))).on('error', reject);
  });
}

function ask(q) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((r) => rl.question(q, (a) => (rl.close(), r(a.trim()))));
}

async function main() {
  const backupDir = path.resolve(String(args.dir || process.env.BACKUP_DIR || './backups'));
  const mediaDir = path.resolve(process.env.MEDIA_DIR || './storage/media');
  const conn = dbConnection(String(args['database-url'] || process.env.DATABASE_URL || ''));
  const dry = !!args['dry-run'];

  if (!existsSync(backupDir)) throw new Error(`Backup-Ordner nicht gefunden: ${backupDir}`);
  const sets = readdirSync(backupDir)
    .map((f) => /^oelkontor-(\d{8}-\d{6})\.manifest\.json$/.exec(f)?.[1])
    .filter(Boolean)
    .sort();
  if (!sets.length) throw new Error('Keine Sicherung (Manifest) im Backup-Ordner gefunden.');
  const id = String(args.set || sets[sets.length - 1]);
  if (!sets.includes(id)) throw new Error(`Sicherung ${id} nicht gefunden. Vorhanden: ${sets.join(', ')}`);

  const manifest = JSON.parse(readFileSync(path.join(backupDir, `oelkontor-${id}.manifest.json`), 'utf8'));
  const dumpFile = path.join(backupDir, manifest.dump.file);
  console.log(`Sicherung ${id} (erstellt ${manifest.createdAt}, App ${manifest.appVersion})`);
  console.log(`Ziel-Datenbank: ${conn.database}@${conn.host}:${conn.port}`);

  console.log('Prüfsummen prüfen …');
  if ((await sha256(dumpFile)) !== manifest.dump.sha256) throw new Error('Prüfsumme der Datenbanksicherung stimmt nicht – Datei beschädigt.');
  const mediaFile = manifest.media && !args['no-media'] ? path.join(backupDir, manifest.media.file) : null;
  if (mediaFile && (await sha256(mediaFile)) !== manifest.media.sha256) throw new Error('Prüfsumme der Mediensicherung stimmt nicht – Datei beschädigt.');
  console.log('  OK');

  const pgRestore = pgBin('pg_restore');
  const list = runTool(pgRestore, ['--list', dumpFile], { password: conn.password });
  if (list.status !== 0) throw new Error(`pg_restore kann die Sicherung nicht lesen: ${list.stderr}`);
  console.log(`  Dump enthält ${list.stdout.split('\n').filter((l) => l && !l.startsWith(';')).length} Objekte.`);

  if (dry) {
    console.log('\nDry-Run: Es wurde nichts verändert.');
    return;
  }

  if (!args.yes) {
    console.log('\nACHTUNG: Der aktuelle Datenbestand der Ziel-Datenbank wird überschrieben.');
    const a = await ask('Zum Fortfahren „JA“ eingeben: ');
    if (a !== 'JA') {
      console.log('Abgebrochen.');
      return;
    }
  }

  console.log('Datenbank wiederherstellen …');
  const res = runTool(
    pgRestore,
    ['--clean', '--if-exists', '--no-owner', '--no-privileges', '--exit-on-error', '--dbname', conn.toolUrl, dumpFile],
    { password: conn.password },
  );
  if (res.status !== 0) throw new Error(`pg_restore fehlgeschlagen: ${(res.stderr || '').trim()}`);

  if (mediaFile) {
    console.log('Medien wiederherstellen …');
    if (existsSync(mediaDir)) {
      const moved = `${mediaDir}.vor-restore-${stamp()}`;
      renameSync(mediaDir, moved);
      console.log(`  bisheriger Medienordner gesichert als ${moved}`);
    }
    mkdirSync(path.dirname(mediaDir), { recursive: true });
    const tar = spawnSync('tar', tarArgs(['-xzf', mediaFile, '-C', path.dirname(mediaDir)]), { encoding: 'utf8' });
    if (tar.status !== 0) throw new Error(`tar fehlgeschlagen: ${(tar.stderr || '').trim()}`);
    if (manifest.media.dir !== path.basename(mediaDir)) {
      renameSync(path.join(path.dirname(mediaDir), manifest.media.dir), mediaDir);
    }
  }

  console.log('Verifikation …');
  const counts = await tableCounts(conn);
  const tables = Object.keys(counts);
  console.log(`  ${tables.length} Tabellen vorhanden.`);
  let diff = 0;
  if (manifest.rowCounts) {
    for (const [t, n] of Object.entries(manifest.rowCounts)) {
      if (counts[t] !== n) {
        diff++;
        console.log(`  Abweichung in ${t}: Sicherung ${n}, jetzt ${counts[t]}`);
      }
    }
    console.log(diff === 0 ? '  Alle Zeilenzahlen stimmen mit dem Manifest überein.' : `  ${diff} Tabelle(n) weichen ab.`);
  }
  console.log('\nRestore abgeschlossen. Anwendung neu starten (Plesk: „Neu starten“) und Funktionen prüfen.');
  if (diff) process.exitCode = 2;
}

main().catch((e) => {
  console.error('Restore fehlgeschlagen:', e.message);
  process.exit(1);
});
