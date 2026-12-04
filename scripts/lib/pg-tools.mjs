// Gemeinsame Hilfsfunktionen für backup.mjs und restore.mjs
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

export function loadEnv() {
  try {
    require('dotenv').config({ quiet: true });
  } catch {
    /* ohne dotenv: nur echte Umgebungsvariablen */
  }
}

export function parseArgs(argv = process.argv.slice(2)) {
  const out = {};
  for (const a of argv) {
    if (!a.startsWith('--')) continue;
    const [k, ...v] = a.slice(2).split('=');
    out[k] = v.length ? v.join('=') : true;
  }
  return out;
}

/** Pfad zu einem PostgreSQL-Programm. PG_BIN_DIR leer = im PATH suchen. */
export function pgBin(name) {
  const dir = process.env.PG_BIN_DIR;
  const exe = process.platform === 'win32' ? `${name}.exe` : name;
  if (dir) {
    const full = path.join(dir, exe);
    if (!existsSync(full)) throw new Error(`${exe} wurde in PG_BIN_DIR (${dir}) nicht gefunden.`);
    return full;
  }
  const probe = spawnSync(exe, ['--version'], { encoding: 'utf8' });
  if (probe.error || probe.status !== 0) {
    throw new Error(
      `${name} wurde nicht gefunden. Auf Ubuntu: "sudo apt install postgresql-client" – oder PG_BIN_DIR auf das bin-Verzeichnis von PostgreSQL setzen.`,
    );
  }
  return exe;
}

/**
 * Zerlegt DATABASE_URL. Prisma erlaubt "?schema=…", libpq/pg_dump nicht –
 * daher wird eine bereinigte URL für die PostgreSQL-Werkzeuge erzeugt; das Passwort geht über PGPASSWORD.
 */
export function dbConnection(urlString = process.env.DATABASE_URL) {
  if (!urlString) throw new Error('DATABASE_URL ist nicht gesetzt (siehe .env.example).');
  const u = new URL(urlString);
  const schema = u.searchParams.get('schema') || 'public';
  const password = decodeURIComponent(u.password);
  const clean = new URL(urlString);
  clean.searchParams.delete('schema');
  clean.password = '';
  return {
    schema,
    password,
    database: decodeURIComponent(u.pathname.replace(/^\//, '')),
    host: u.hostname,
    port: u.port || '5432',
    user: decodeURIComponent(u.username),
    // Verbindung ohne Passwort in der URL (PGPASSWORD wird separat übergeben)
    toolUrl: clean.toString(),
    pgUrl: (() => {
      const p = new URL(urlString);
      p.searchParams.delete('schema');
      return p.toString();
    })(),
  };
}

export function runTool(bin, args, { password, input } = {}) {
  const res = spawnSync(bin, args, {
    encoding: 'utf8',
    input,
    env: { ...process.env, PGPASSWORD: password ?? process.env.PGPASSWORD ?? '' },
    maxBuffer: 1024 * 1024 * 64,
  });
  if (res.error) throw res.error;
  return res;
}

/** Zeilenzahlen aller Tabellen des Schemas (zur Verifikation von Backup/Restore). */
export async function tableCounts(conn) {
  const { Client } = require('pg');
  const client = new Client({ connectionString: conn.pgUrl });
  await client.connect();
  try {
    const t = await client.query(
      `SELECT table_name FROM information_schema.tables WHERE table_schema = $1 AND table_type = 'BASE TABLE' ORDER BY table_name`,
      [conn.schema],
    );
    const counts = {};
    for (const { table_name } of t.rows) {
      const q = await client.query(`SELECT count(*)::int AS n FROM "${conn.schema.replace(/"/g, '""')}"."${table_name.replace(/"/g, '""')}"`);
      counts[table_name] = q.rows[0].n;
    }
    return counts;
  } finally {
    await client.end();
  }
}

export function stamp(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

/** tar-Argumente; GNU tar unter Windows (Git Bash) braucht --force-local und Schrägstriche in Pfaden. */
export function tarArgs(base) {
  const v = spawnSync('tar', ['--version'], { encoding: 'utf8' });
  const gnu = /GNU tar/i.test(v.stdout || '');
  if (!(gnu && process.platform === 'win32')) return base;
  return ['--force-local', ...base.map((a) => (/^[A-Za-z]:\\/.test(a) ? a.replace(/\\/g, '/') : a))];
}
