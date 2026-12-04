import 'server-only';

/** Zentraler, validierter Zugriff auf Umgebungsvariablen. */
function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Umgebungsvariable ${name} fehlt (siehe .env.example).`);
  return v;
}

export const env = {
  get databaseUrl() {
    return required('DATABASE_URL');
  },
  get appSecret() {
    const s = required('APP_SECRET');
    if (s.length < 32) throw new Error('APP_SECRET muss mindestens 32 Zeichen lang sein.');
    return s;
  },
  get siteUrl() {
    return (process.env.SITE_URL ?? '').replace(/\/+$/, '');
  },
  get mediaDir() {
    return process.env.MEDIA_DIR ?? './storage/media';
  },
  get backupDir() {
    return process.env.BACKUP_DIR ?? './backups';
  },
  get cronToken() {
    return process.env.CRON_TOKEN ?? '';
  },
  get trustProxy() {
    return process.env.TRUST_PROXY === 'true';
  },
  get isProd() {
    return process.env.NODE_ENV === 'production';
  },
};
