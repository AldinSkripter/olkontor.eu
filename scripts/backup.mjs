// Backup: PostgreSQL-Dump (Custom-Format, komprimiert) + Medien (tar.gz) + Manifest mit Prüfsummen.
//   npm run backup
//   npm run backup -- --keep=14 --dir=/pfad/zu/backups --no-media
// Voraussetzung: pg_dump (Ubuntu: sudo apt install postgresql-client) oder PG_BIN_DIR.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, createReadStream, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { dbConnection, loadEnv, parseArgs, pgBin, runTool, stamp, tableCounts, tarArgs } from './lib/pg-tools.mjs';

loadEnv();
const args = parseArgs();

function sha256(file) {
  return new Promise((resolve, reject) => {
    const h = createHash('sha256');
    createReadStream(file).on('data', (d) => h.update(d)).on('end', () => resolve(h.digest('hex'))).on('error', reject);
  });
}

async function main() {
  const conn = dbConnection();
  const backupDir = path.resolve(String(args.dir || process.env.BACKUP_DIR || './backups'));
  const mediaDir = path.resolve(process.env.MEDIA_DIR || './storage/media');
  const keep = Math.max(1, parseInt(String(args.keep ?? '14'), 10) || 14);
  const withMedia = !args['no-media'];
  mkdirSync(backupDir, { recursive: true, mode: 0o700 });

  const id = stamp();
  const dumpFile = path.join(backupDir, `oelkontor-${id}.dump`);
  const mediaFile = path.join(backupDir, `oelkontor-${id}-media.tar.gz`);
  const manifestFile = path.join(backupDir, `oelkontor-${id}.manifest.json`);

  console.log(`[1/4] Datenbank sichern (${conn.database}@${conn.host}:${conn.port}) …`);
  const pgDump = pgBin('pg_dump');
  const dump = runTool(
    pgDump,
    ['--format=custom', '--compress=6', '--no-owner', '--no-privileges', `--schema=${conn.schema}`, '--file', dumpFile, conn.toolUrl],
    { password: conn.password },
  );
  if (dump.status !== 0) {
    rmSync(dumpFile, { force: true });
    throw new Error(`pg_dump fehlgeschlagen: ${(dump.stderr || '').trim()}`);
  }
  chmodSync(dumpFile, 0o600);

  let mediaInfo = null;
  if (withMedia && existsSync(mediaDir)) {
    console.log('[2/4] Medien sichern …');
    const tar = spawnSync('tar', tarArgs(['-czf', mediaFile, '-C', path.dirname(mediaDir), path.basename(mediaDir)]), { encoding: 'utf8' });
    if (tar.status !== 0) {
      rmSync(dumpFile, { force: true });
      rmSync(mediaFile, { force: true });
      throw new Error(`tar fehlgeschlagen: ${(tar.stderr || tar.error?.message || '').trim()}`);
    }
    chmodSync(mediaFile, 0o600);
    mediaInfo = { file: path.basename(mediaFile), size: statSync(mediaFile).size, sha256: await sha256(mediaFile), dir: path.basename(mediaDir) };
  } else {
    console.log('[2/4] Medien übersprungen (kein Medienordner vorhanden oder --no-media).');
  }

  console.log('[3/4] Manifest und Prüfsummen schreiben …');
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  let counts = null;
  try {
    counts = await tableCounts(conn);
  } catch (e) {
    console.warn(`Hinweis: Zeilenzahlen konnten nicht ermittelt werden (${e.message}).`);
  }
  const manifest = {
    createdAt: new Date().toISOString(),
    app: pkg.name,
    appVersion: pkg.version,
    format: 'pg_dump custom',
    database: conn.database,
    schema: conn.schema,
    dump: { file: path.basename(dumpFile), size: statSync(dumpFile).size, sha256: await sha256(dumpFile) },
    media: mediaInfo,
    rowCounts: counts,
  };
  writeFileSync(manifestFile, JSON.stringify(manifest, null, 2), { mode: 0o600 });
  chmodSync(manifestFile, 0o600);

  console.log(`[4/4] Alte Sicherungen aufräumen (die letzten ${keep} Sätze bleiben) …`);
  const sets = readdirSync(backupDir)
    .map((f) => /^oelkontor-(\d{8}-\d{6})\.manifest\.json$/.exec(f)?.[1])
    .filter(Boolean)
    .sort()
    .reverse();
  for (const old of sets.slice(keep)) {
    for (const f of readdirSync(backupDir).filter((x) => x.startsWith(`oelkontor-${old}`))) rmSync(path.join(backupDir, f), { force: true });
    console.log(`  entfernt: Sicherung ${old}`);
  }

  console.log(`\nFertig. Sicherung ${id}:`);
  console.log(`  Datenbank: ${dumpFile} (${(manifest.dump.size / 1024).toFixed(0)} KiB)`);
  if (mediaInfo) console.log(`  Medien:    ${mediaFile} (${(mediaInfo.size / 1024).toFixed(0)} KiB)`);
  console.log(`  Manifest:  ${manifestFile}`);
  console.log('Wichtig: Sicherungen zusätzlich außerhalb des Servers ablegen (siehe docs/BACKUP-RESTORE.md).');
}

main().catch((e) => {
  console.error('Backup fehlgeschlagen:', e.message);
  process.exit(1);
});
