'use strict';
/**
 * Startdatei für Plesk (Phusion Passenger) und den Betrieb per systemd/pm2.
 *
 * - CommonJS, weil Passenger die Startdatei per require() lädt.
 * - Startet Next.js programmgesteuert im Produktionsmodus (vorher: `npm run build`).
 * - Port: process.env.PORT (Passenger/Plesk setzt ihn bzw. fängt listen() ab), Standard 3000.
 * - Umgebungsvariablen: aus Plesk ("Umgebungsvariablen") oder aus einer .env im Projektordner.
 */
const http = require('node:http');
const path = require('node:path');
const fs = require('node:fs');

// .env laden (überschreibt keine bereits gesetzten Variablen, z. B. aus Plesk)
try {
  require('dotenv').config({ path: path.join(__dirname, '.env'), quiet: true });
} catch {
  /* dotenv nicht installiert oder keine .env – Variablen kommen dann aus der Umgebung */
}

const log = (msg) => console.log(`[${new Date().toISOString()}] ${msg}`);
const fail = (msg) => {
  console.error(`\n[Öl-Kontor] START ABGEBROCHEN: ${msg}\n`);
  process.exit(1);
};

// ───── Pflichtangaben prüfen (verständliche Meldungen statt kryptischer Stacktraces) ─────
if (process.env.NODE_ENV !== 'production') process.env.NODE_ENV = 'production';
if (!process.env.DATABASE_URL) {
  fail('Die Umgebungsvariable DATABASE_URL fehlt. Bitte in Plesk unter „Node.js → Umgebungsvariablen“ oder in der Datei .env setzen (siehe .env.example).');
}
if (!process.env.APP_SECRET || process.env.APP_SECRET.length < 32) {
  fail('APP_SECRET fehlt oder ist kürzer als 32 Zeichen. Erzeugen: node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'base64url\'))"');
}
if (!fs.existsSync(path.join(__dirname, '.next', 'BUILD_ID'))) {
  fail('Es gibt keinen Produktions-Build. Bitte zuerst „npm run build“ ausführen.');
}

const port = parseInt(process.env.PORT || '3000', 10);
const hostname = process.env.HOSTNAME_BIND || process.env.HOST || '127.0.0.1';

const next = require('next');
const app = next({ dev: false, dir: __dirname, hostname, port });
const handle = app.getRequestHandler();

let server;
let shuttingDown = false;

app
  .prepare()
  .then(() => {
    server = http.createServer((req, res) => {
      Promise.resolve(handle(req, res)).catch((err) => {
        console.error('[Öl-Kontor] Fehler bei der Anfrage:', err);
        if (!res.headersSent) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        }
        res.end('Interner Serverfehler');
      });
    });
    server.keepAliveTimeout = 65_000;
    server.headersTimeout = 66_000;
    server.on('error', (err) => {
      if (err && err.code === 'EADDRINUSE') fail(`Port ${port} ist bereits belegt. Anderen PORT setzen oder den laufenden Prozess beenden.`);
      fail(`Serverfehler: ${err && err.message}`);
    });
    // Unter Passenger wird listen(port) automatisch auf den Passenger-Socket umgeleitet.
    server.listen(port, hostname, () => {
      log(`Öl-Kontor läuft (Node ${process.version}, NODE_ENV=${process.env.NODE_ENV}) auf http://${hostname}:${port}`);
      log('Health-Check: GET /api/health');
    });
  })
  .catch((err) => fail(`Next.js konnte nicht gestartet werden: ${err && err.message}`));

function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  log(`${signal} empfangen – fahre geordnet herunter …`);
  const force = setTimeout(() => process.exit(1), 10_000);
  force.unref();
  if (!server) process.exit(0);
  server.close(() => {
    log('Server beendet.');
    process.exit(0);
  });
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('unhandledRejection', (reason) => console.error('[Öl-Kontor] Unbehandelte Promise-Ablehnung:', reason));
process.on('uncaughtException', (err) => {
  console.error('[Öl-Kontor] Unbehandelte Ausnahme:', err);
  shutdown('uncaughtException');
});
