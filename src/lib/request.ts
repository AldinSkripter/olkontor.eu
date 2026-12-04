import 'server-only';
import { headers } from 'next/headers';
import { env } from './env';
import { keyedHash } from './crypto';

type HeaderLike = { get(name: string): string | null };

export function clientIpFrom(h: HeaderLike): string {
  if (env.trustProxy) {
    const xff = h.get('x-forwarded-for');
    if (xff) return xff.split(',')[0].trim();
    const real = h.get('x-real-ip');
    if (real) return real.trim();
  }
  return h.get('x-client-ip') ?? 'unknown';
}

export async function getClientIp(): Promise<string> {
  return clientIpFrom(await headers());
}

export function ipHash(ip: string): string {
  return keyedHash(ip, 'ip');
}

/** Schutz gegen Cross-Site-Anfragen für Route-Handler (zusätzlich zu SameSite-Cookies). */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return false;
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
