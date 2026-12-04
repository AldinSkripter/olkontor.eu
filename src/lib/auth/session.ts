import 'server-only';
import { cache } from 'react';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { env } from '@/lib/env';
import { randomToken, sha256 } from '@/lib/crypto';
import { clientIpFrom } from '@/lib/request';
import type { UserRole } from '@/generated/prisma/enums';

const IDLE_MS = 2 * 60 * 60 * 1000; // 2 Stunden Inaktivität
const ABSOLUTE_MS = 12 * 60 * 60 * 1000; // maximal 12 Stunden
const MFA_MS = 10 * 60 * 1000;

function secureCookies() {
  return env.siteUrl ? env.siteUrl.startsWith('https://') : env.isProd;
}
export const SESSION_COOKIE = () => (secureCookies() ? '__Host-ok_session' : 'ok_session');

export async function createSession(userId: string, opts: { mfaPending?: boolean } = {}) {
  const token = randomToken(32);
  const h = await headers();
  const ttl = opts.mfaPending ? MFA_MS : ABSOLUTE_MS;
  await db.session.create({
    data: {
      id: sha256(token),
      userId,
      mfaPending: !!opts.mfaPending,
      expiresAt: new Date(Date.now() + ttl),
      ip: clientIpFrom(h),
      userAgent: (h.get('user-agent') ?? '').slice(0, 255),
    },
  });
  (await cookies()).set(SESSION_COOKIE(), token, {
    httpOnly: true,
    secure: secureCookies(),
    sameSite: 'lax',
    path: '/',
    maxAge: Math.floor(ttl / 1000),
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE())?.value;
  if (token) await db.session.deleteMany({ where: { id: sha256(token) } });
  jar.delete(SESSION_COOKIE());
}

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  totpEnabled: boolean;
  sessionId: string;
  mfaPending: boolean;
};

/** Liest die aktuelle Sitzung (pro Request gecacht). Gibt auch Sitzungen im 2FA-Zwischenschritt zurück. */
export const getSession = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE())?.value;
  if (!token) return null;
  const id = sha256(token);
  const session = await db.session.findUnique({ where: { id }, include: { user: true } });
  if (!session || session.expiresAt < new Date() || !session.user.active) {
    if (session) await db.session.delete({ where: { id } }).catch(() => undefined);
    return null;
  }
  const now = Date.now();
  if (!session.mfaPending && now - session.lastSeenAt.getTime() > IDLE_MS) {
    await db.session.delete({ where: { id } }).catch(() => undefined);
    return null;
  }
  // Aktivität höchstens einmal pro Minute schreiben
  if (now - session.lastSeenAt.getTime() > 60_000) {
    await db.session.update({ where: { id }, data: { lastSeenAt: new Date() } }).catch(() => undefined);
  }
  const u = session.user;
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    totpEnabled: u.totpEnabled,
    sessionId: id,
    mfaPending: session.mfaPending,
  };
});

/** Für alle Admin-Seiten und Server Actions: erzwingt eine vollständig angemeldete Sitzung. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSession();
  if (!user || user.mfaPending) redirect('/admin/login');
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== 'ADMIN') redirect('/admin?fehler=berechtigung');
  return user;
}

/** Für Route-Handler: gibt null statt Redirect zurück. */
export async function getApiUser(): Promise<SessionUser | null> {
  const user = await getSession();
  return user && !user.mfaPending ? user : null;
}

export async function revokeOtherSessions(userId: string, keepSessionId: string) {
  await db.session.deleteMany({ where: { userId, NOT: { id: keepSessionId } } });
}
