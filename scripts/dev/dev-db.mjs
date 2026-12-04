// Startet eine lokale PostgreSQL-Instanz für Entwicklung und Tests (nur Entwicklung, nicht für Produktion).
// Nutzung: node scripts/dev/dev-db.mjs [--name=dev|test] [--port=54329]
import EmbeddedPostgres from 'embedded-postgres';
import { existsSync } from 'node:fs';
import path from 'node:path';

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')),
);
const name = args.name ?? 'dev';
const port = Number(args.port ?? 54329);
const dir = path.resolve('.devdb', name);
const fresh = !existsSync(path.join(dir, 'PG_VERSION'));

const pg = new EmbeddedPostgres({
  databaseDir: dir,
  user: 'oelkontor',
  password: 'oelkontor_dev',
  port,
  persistent: true,
  initdbFlags: ['--encoding=UTF8', '--locale=C', '--lc-collate=C', '--lc-ctype=C'],
});

if (fresh) await pg.initialise();
await pg.start();
if (fresh) await pg.createDatabase('oelkontor');
console.log(`PostgreSQL läuft: postgresql://oelkontor:oelkontor_dev@localhost:${port}/oelkontor`);

const stop = async () => {
  await pg.stop();
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
setInterval(() => {}, 1 << 30);
