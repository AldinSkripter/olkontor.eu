'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { db } from '@/lib/db';
import { requireAdmin, requireUser, revokeOtherSessions } from '@/lib/auth/session';
import { audit } from '@/lib/audit';
import { getClientIp } from '@/lib/request';
import { defineAction, UserError } from '@/lib/admin/action';
import { hashPassword, validatePasswordStrength, verifyPassword } from '@/lib/auth/password';
import { decryptTotpSecret, encryptTotpSecret, generateRecoveryCodes, generateTotpSecret, totpSetupData, verifyTotp } from '@/lib/auth/totp';
import { randomToken, sha256 } from '@/lib/crypto';
import { rateLimit } from '@/lib/rate-limit';
import { sendEmail } from '@/lib/email/send';
import { getBaseUrl } from '@/lib/seo';
import { wouldLeaveNoAdmin } from '@/lib/services/security';

/* ───────── Passwort ───────── */

const pwSchema = z.object({ current: z.string().min(1, 'Aktuelles Passwort ist erforderlich.').max(200), password: z.string().max(200), password2: z.string().max(200) });

export const changePasswordAction = defineAction({ schema: pwSchema, role: 'user' }, async (input, ctx) => {
  if (!(await rateLimit(`pwchange:${ctx.user.id}`, 6, 900)).ok) throw new UserError('Zu viele Versuche. Bitte warten Sie 15 Minuten.');
  const user = await db.user.findUnique({ where: { id: ctx.user.id } });
  if (!user || !(await verifyPassword(user.passwordHash, input.current))) throw new UserError('Das aktuelle Passwort ist nicht korrekt.', { current: 'Nicht korrekt.' });
  if (input.password !== input.password2) throw new UserError('Die Passwörter stimmen nicht überein.', { password2: 'Die Passwörter stimmen nicht überein.' });
  if (input.password === input.current) throw new UserError('Das neue Passwort muss sich vom aktuellen unterscheiden.', { password: 'Bitte ein neues Passwort wählen.' });
  const weak = validatePasswordStrength(input.password, [user.email, user.name]);
  if (weak) throw new UserError(weak, { password: weak });
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(input.password), failedAttempts: 0, lockedUntil: null } });
  await revokeOtherSessions(user.id, ctx.user.sessionId);
  await ctx.log('password.changed', 'user', user.id);
  return { message: 'Passwort geändert. Alle anderen Sitzungen wurden beendet.' };
});

/* ───────── 2FA ───────── */

export const startTotpAction = defineAction({ schema: z.object({}), role: 'user' }, async (_i, ctx) => {
  const user = await db.user.findUnique({ where: { id: ctx.user.id } });
  if (!user) throw new UserError('Benutzer nicht gefunden.');
  if (user.totpEnabled) throw new UserError('Die Zwei-Faktor-Authentifizierung ist bereits aktiv.');
  const secret = generateTotpSecret();
  await db.user.update({ where: { id: user.id }, data: { totpSecretEnc: encryptTotpSecret(secret) } });
  const setup = await totpSetupData(secret, user.email);
  return { data: { qr: setup.qr, secret } };
});

export const confirmTotpAction = defineAction({ schema: z.object({ code: z.string().trim().max(20) }), role: 'user' }, async (input, ctx) => {
  if (!(await rateLimit(`totp-confirm:${ctx.user.id}`, 8, 600)).ok) throw new UserError('Zu viele Versuche. Bitte warten Sie einige Minuten.');
  const user = await db.user.findUnique({ where: { id: ctx.user.id } });
  if (!user?.totpSecretEnc || user.totpEnabled) throw new UserError('Bitte starten Sie die Einrichtung erneut.');
  if (!verifyTotp(decryptTotpSecret(user.totpSecretEnc), input.code, user.email)) throw new UserError('Der Code ist ungültig. Bitte prüfen Sie die Uhrzeit Ihres Geräts und versuchen Sie es erneut.', { code: 'Ungültiger Code.' });
  const codes = generateRecoveryCodes();
  await db.user.update({ where: { id: user.id }, data: { totpEnabled: true, recoveryCodes: codes.hashed } });
  await ctx.log('2fa.enabled', 'user', user.id);
  return { message: '2FA aktiviert.', data: { codes: codes.plain } };
});

export const disableTotpAction = defineAction({ schema: z.object({ password: z.string().min(1, 'Passwort ist erforderlich.').max(200) }), role: 'user' }, async (input, ctx) => {
  if (!(await rateLimit(`totp-disable:${ctx.user.id}`, 6, 900)).ok) throw new UserError('Zu viele Versuche. Bitte warten Sie einige Minuten.');
  const user = await db.user.findUnique({ where: { id: ctx.user.id } });
  if (!user || !(await verifyPassword(user.passwordHash, input.password))) throw new UserError('Das Passwort ist nicht korrekt.', { password: 'Nicht korrekt.' });
  await db.user.update({ where: { id: user.id }, data: { totpEnabled: false, totpSecretEnc: null, recoveryCodes: [] } });
  await ctx.log('2fa.disabled', 'user', user.id);
  return { message: '2FA deaktiviert.' };
});

/* ───────── Sitzungen ───────── */

export async function revokeSessionAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get('id') ?? '');
  await db.session.deleteMany({ where: { id, userId: user.id, NOT: { id: user.sessionId } } });
  await audit({ action: 'session.revoked', userId: user.id, userEmail: user.email, ip: await getClientIp() });
  redirect(`/admin/sicherheit?ok=${encodeURIComponent('Sitzung beendet.')}#sitzungen`);
}

export async function revokeOtherSessionsAction() {
  const user = await requireUser();
  await revokeOtherSessions(user.id, user.sessionId);
  await audit({ action: 'session.revoked_all_others', userId: user.id, userEmail: user.email, ip: await getClientIp() });
  redirect(`/admin/sicherheit?ok=${encodeURIComponent('Alle anderen Sitzungen wurden beendet.')}#sitzungen`);
}

/* ───────── Benutzerverwaltung (nur Administratoren) ───────── */

const createSchema = z.object({
  email: z.string().trim().toLowerCase().email('Bitte eine gültige E-Mail-Adresse eingeben.').max(254),
  name: z.string().trim().min(1, 'Name ist erforderlich.').max(100),
  role: z.enum(['ADMIN', 'EDITOR']),
});

const INVITE_MINUTES = 72 * 60;

export const createUserAction = defineAction({ schema: createSchema, role: 'admin' }, async (input, ctx) => {
  if (await db.user.findUnique({ where: { email: input.email } })) throw new UserError('Für diese E-Mail-Adresse existiert bereits ein Konto.', { email: 'Bereits vergeben.' });
  // Zufälliges, unbekanntes Passwort – der Benutzer legt sein eigenes über den Einladungslink fest
  const user = await db.user.create({ data: { email: input.email, name: input.name, role: input.role, passwordHash: await hashPassword(randomToken(32)) } });
  const token = randomToken(32);
  await db.passwordResetToken.create({ data: { userId: user.id, tokenHash: sha256(token), expiresAt: new Date(Date.now() + INVITE_MINUTES * 60_000) } });
  const link = `${await getBaseUrl()}/admin/passwort-zuruecksetzen/${token}`;
  const mail = await sendEmail({ template: 'password_reset', to: user.email, vars: { name: user.name, link, gueltig_minuten: String(INVITE_MINUTES) }, related: { type: 'user', id: user.id } });
  await ctx.log('user.created', 'user', user.id, { role: input.role });
  return mail.ok
    ? { message: `Benutzer angelegt. Die Einladung wurde an ${user.email} gesendet (Link 72 Stunden gültig).` }
    : { message: 'Benutzer angelegt. Die E-Mail konnte nicht gesendet werden – geben Sie diesen Einladungslink einmalig persönlich weiter (72 Stunden gültig):', data: { link } };
});

async function guardTarget(formData: FormData, kind: 'role' | 'active') {
  const admin = await requireAdmin();
  const id = String(formData.get('id') ?? '');
  const users = await db.user.findMany({ select: { id: true, role: true, active: true } });
  const target = users.find((u) => u.id === id);
  if (!target) redirect('/admin/sicherheit');
  if (id === admin.id) redirect(`/admin/sicherheit?fehler=${encodeURIComponent('Sie können Ihr eigenes Konto hier nicht ändern.')}#benutzer`);
  const losesAdmin = target.role === 'ADMIN' && target.active && (kind === 'active' || String(formData.get('role')) !== 'ADMIN');
  if (losesAdmin && wouldLeaveNoAdmin(users, id)) redirect(`/admin/sicherheit?fehler=${encodeURIComponent('Mindestens ein aktiver Administrator muss bestehen bleiben.')}#benutzer`);
  return { admin, target };
}

export async function setUserRoleAction(formData: FormData) {
  const role = String(formData.get('role'));
  if (role !== 'ADMIN' && role !== 'EDITOR') redirect('/admin/sicherheit');
  const { admin, target } = await guardTarget(formData, 'role');
  await db.user.update({ where: { id: target.id }, data: { role } });
  await audit({ action: 'user.role_changed', userId: admin.id, userEmail: admin.email, entityType: 'user', entityId: target.id, meta: { role }, ip: await getClientIp() });
  redirect(`/admin/sicherheit?ok=${encodeURIComponent('Rolle geändert.')}#benutzer`);
}

export async function toggleUserActiveAction(formData: FormData) {
  const { admin, target } = await guardTarget(formData, 'active');
  const active = !target.active;
  await db.user.update({ where: { id: target.id }, data: { active } });
  if (!active) await db.session.deleteMany({ where: { userId: target.id } });
  await audit({ action: active ? 'user.activated' : 'user.deactivated', userId: admin.id, userEmail: admin.email, entityType: 'user', entityId: target.id, ip: await getClientIp() });
  redirect(`/admin/sicherheit?ok=${encodeURIComponent(active ? 'Benutzer aktiviert.' : 'Benutzer deaktiviert und abgemeldet.')}#benutzer`);
}
