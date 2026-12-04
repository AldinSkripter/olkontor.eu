import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../src/generated/prisma/client';

/** Prisma-Client für Skripte (Setup, Admin-Anlage, Backup) – ohne Next.js-Laufzeit. */
export function createScriptClient() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL fehlt (siehe .env.example).');
  const schema = new URL(url).searchParams.get('schema') ?? undefined;
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: url }, schema ? { schema } : undefined) });
}
