'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { db } from '@/lib/db';
import { audit } from '@/lib/audit';
import { getClientIp, ipHash } from '@/lib/request';
import { rateLimit, resetRateLimit } from '@/lib/rate-limit';
import { dummyVerify, hashPassword, validatePasswordStrength, verifyPassword } from '@/lib/auth/password';
import { createSession, destroySession, getSession } from '@/lib/auth/session';
import { decryptTotpSecret, hashRecoveryCode, verifyTotp } from '@/lib/auth/totp';
import { randomToken, sha256 } from '@/lib/crypto';
import { sendEmail } from '@/lib/email/send';
import { getBaseUrl } from '@/lib/seo';
import type { ActionState } from '@/lib/admin/form';

const GENERIC_LOGIN_ERROR = 'E-Mail-Adresse oder Passwort ist nicht korrekt.';
const MAX_FAILED = 5;
const LOCK_MINUTES = 15;

const loginSchema = z.object({ email: z.string().trim().toLowerCase().email().max(254), password: z.string().min(1).max(200) });

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse({ email: formData.get('email'), password: formData.get('password') });
  if (!parsed.success) return { ok: false, error: GENERIC_LOGIN_ERROR };
  const { email, password } = parsed.data;
  const ip = await getClientIp();

  const byIp = await rateLimit(`login:ip:${ipHash(ip)}`, 15, 900);
  const byEmail = await rateLimit(`login:email:${sha256(email)}`, 8, 900);
  if (!byIp.ok || !byEmail.ok) {
    return { ok: false, error: 'Zu viele Anmeldeversuche. Bitte warten Sie einige Minuten und versuchen Sie es erneut.' };
  }

  const user = await db.user.findUnique({ where: { email } });
  if (!user || !user.active) {
    await dummyVerify(password);
    await audit({ action: 'login.failed', userEmail: email, ip, meta: { reason: 'unknown' } });
    return { ok: false, error: GENERIC_LOGIN_ERROR };
  }
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    await audit({ action: 'login.blocked', userId: user.id, userEmail: email, ip });
    return { ok: false, error: `Das Konto ist vorübergehend gesperrt. Bitte versuchen Sie es in ${LOCK_MINUTES} Minuten erneut.` };
  }
  const valid = await verifyPassword(user.passwordHash, password);
  if (!valid) {
    const failed = user.failedAttempts + 1;
    await db.user.update({
      where: { id: user.id },
      data: { failedAttempts: failed >= MAX_FAILED ? 0 : failed, lockedUntil: failed >= MAX_FAILED ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null },
    });
    await audit({ action: 'login.failed', userId: user.id, userEmail: email, ip, meta: { failed } });
    return { ok: false, error: GENERIC_LOGIN_ERROR };
  }

  await db.user.update({ where: { id: user.id }, data: { failedAttempts: 0, lockedUntil: null } });
  await resetRateLimit(`login:email:${sha256(email)}`);
  if (user.totpEnabled) {
    await createSession(user.id, { mfaPending: true });
    redirect('/admin/login/2fa');
  }
  await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await createSession(user.id);
  await audit({ action: 'login.success', userId: user.id, userEmail: email, ip });
  redirect('/admin');
}

export async function verify2faAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await getSession();
  if (!session || !session.mfaPending) redirect('/admin/login');
  const ip = await getClientIp();
  const rl = await rateLimit(`mfa:${session.id}`, 6, 600);
  if (!rl.ok) return { ok: false, error: 'Zu viele Versuche. Bitte melden Sie sich erneut an.' };

  const code = String(formData.get('code') ?? '').trim();
  const user = await db.user.findUnique({ where: { id: session.id } });
  if (!user?.totpSecretEnc) redirect('/admin/login');

  let ok = verifyTotp(decryptTotpSecret(user.totpSecretEnc), code, user.email);
  if (!ok && /^[a-z0-9]{4}-[a-z0-9]{4}$/i.test(code)) {
    const h = hashRecoveryCode(code);
    if (user.recoveryCodes.includes(h)) {
      ok = true;
      await db.user.update({ where: { id: user.id }, data: { recoveryCodes: user.recoveryCodes.filter((c) => c !== h) } });
      await audit({ action: 'login.recovery_code_used', userId: user.id, userEmail: user.email, ip });
    }
  }
  if (!ok) {
    await audit({ action: 'login.2fa_failed', userId: user.id, userEmail: user.email, ip });
    return { ok: false, error: 'Der Code ist ungültig oder abgelaufen.' };
  }
  // Zwischensitzung durch vollwertige Sitzung ersetzen
  await db.session.delete({ where: { id: session.sessionId } }).catch(() => undefined);
  await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await createSession(user.id);
  await audit({ action: 'login.success', userId: user.id, userEmail: user.email, ip, meta: { mfa: true } });
  redirect('/admin');
}

export async function logoutAction() {
  const s = await getSession();
  if (s) await audit({ action: 'logout', userId: s.id, userEmail: s.email, ip: await getClientIp() });
  await destroySession();
  redirect('/admin/login');
}

const RESET_MINUTES = 60;

export async function forgotPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  const ip = await getClientIp();
  const generic: ActionState = {
    ok: true,
    message: 'Wenn ein Konto zu dieser E-Mail-Adresse existiert, haben wir einen Link zum Zurücksetzen gesendet.',
  };
  const rl = await rateLimit(`reset:ip:${ipHash(ip)}`, 5, 3600);
  if (!rl.ok || !z.string().email().safeParse(email).success) return generic;
  const user = await db.user.findUnique({ where: { email } });
  if (!user || !user.active) return generic;
  const per = await rateLimit(`reset:email:${sha256(email)}`, 3, 3600);
  if (!per.ok) return generic;

  const token = randomToken(32);
  await db.passwordResetToken.create({
    data: { userId: user.id, tokenHash: sha256(token), expiresAt: new Date(Date.now() + RESET_MINUTES * 60_000) },
  });
  const link = `${await getBaseUrl()}/admin/passwort-zuruecksetzen/${token}`;
  await sendEmail({
    template: 'password_reset',
    to: user.email,
    vars: { name: user.name, link, gueltig_minuten: String(RESET_MINUTES) },
    related: { type: 'user', id: user.id },
  });
  await audit({ action: 'password.reset_requested', userId: user.id, userEmail: email, ip });
  return generic;
}

const resetSchema = z.object({ token: z.string().min(20).max(100), password: z.string().max(200), password2: z.string().max(200) });

export async function resetPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = resetSchema.safeParse({ token: formData.get('token'), password: formData.get('password'), password2: formData.get('password2') });
  if (!parsed.success) return { ok: false, error: 'Ungültige Eingabe.' };
  const { token, password, password2 } = parsed.data;
  if (password !== password2) return { ok: false, fieldErrors: { password2: 'Die Passwörter stimmen nicht überein.' } };
  const ip = await getClientIp();
  if (!(await rateLimit(`reset-submit:${ipHash(ip)}`, 10, 3600)).ok) return { ok: false, error: 'Zu viele Versuche. Bitte später erneut versuchen.' };

  const row = await db.passwordResetToken.findUnique({ where: { tokenHash: sha256(token) }, include: { user: true } });
  if (!row || row.usedAt || row.expiresAt < new Date()) return { ok: false, error: 'Der Link ist ungültig oder abgelaufen. Bitte fordern Sie einen neuen an.' };
  const weak = validatePasswordStrength(password, [row.user.email, row.user.name]);
  if (weak) return { ok: false, fieldErrors: { password: weak } };

  await db.$transaction([
    db.user.update({ where: { id: row.userId }, data: { passwordHash: await hashPassword(password), failedAttempts: 0, lockedUntil: null } }),
    db.passwordResetToken.update({ where: { id: row.id }, data: { usedAt: new Date() } }),
    db.session.deleteMany({ where: { userId: row.userId } }),
  ]);
  await audit({ action: 'password.reset_completed', userId: row.userId, userEmail: row.user.email, ip });
  redirect('/admin/login?info=passwort');
}
