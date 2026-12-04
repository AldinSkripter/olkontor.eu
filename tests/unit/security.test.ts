import { describe, expect, it } from 'vitest';
import { decrypt, encrypt, keyedHash, randomToken, safeEqual, sha256 } from '@/lib/crypto';
import { hashPassword, verifyPassword } from '@/lib/auth/hash';
import { validatePasswordStrength } from '@/lib/auth/strength';
import { generateRecoveryCodes, generateTotpSecret, hashRecoveryCode, verifyTotp } from '@/lib/auth/totp';
import { Secret, TOTP } from 'otpauth';

describe('crypto', () => {
  it('ver- und entschlüsselt (AES-256-GCM)', () => {
    const c = encrypt('geheim: ä ö ü ß');
    expect(c).not.toContain('geheim');
    expect(decrypt(c)).toBe('geheim: ä ö ü ß');
  });
  it('erzeugt bei jedem Aufruf einen anderen Chiffretext', () => {
    expect(encrypt('x')).not.toBe(encrypt('x'));
  });
  it('erkennt Manipulation', () => {
    const [v, iv, tag, data] = encrypt('abc').split('.');
    const bad = [v, iv, tag, Buffer.from('zzzz').toString('base64url') + data.slice(4)].join('.');
    expect(() => decrypt(bad)).toThrow();
  });
  it('trennt Verwendungszwecke', () => {
    expect(() => decrypt(encrypt('x', 'totp'), 'settings')).toThrow();
  });
  it('Hilfsfunktionen', () => {
    expect(randomToken(16)).toHaveLength(22);
    expect(sha256('a')).toHaveLength(64);
    expect(keyedHash('1.2.3.4')).not.toBe('1.2.3.4');
    expect(keyedHash('1.2.3.4')).toBe(keyedHash('1.2.3.4'));
    expect(safeEqual('abc', 'abc')).toBe(true);
    expect(safeEqual('abc', 'abd')).toBe(false);
    expect(safeEqual('abc', 'abcd')).toBe(false);
  });
});

describe('Passwörter', () => {
  it('hasht mit Argon2id und verifiziert', async () => {
    const h = await hashPassword('Sehr-Sicheres-Passwort-42');
    expect(h.startsWith('$argon2id$')).toBe(true);
    expect(await verifyPassword(h, 'Sehr-Sicheres-Passwort-42')).toBe(true);
    expect(await verifyPassword(h, 'falsch')).toBe(false);
  });
  it('Stärkeregeln', () => {
    expect(validatePasswordStrength('kurz1A!')).toMatch(/12 Zeichen/);
    expect(validatePasswordStrength('aaaaaaaaaaaaaaaa')).toBeTruthy();
    expect(validatePasswordStrength('nurkleinbuchstaben')).toMatch(/drei Zeichenarten/);
    expect(validatePasswordStrength('Max-Mustermann-2026!', ['Max Mustermann', 'max@x.de'])).toBeNull();
    expect(validatePasswordStrength('admin@test.local-Pass1', ['admin@test.local'])).toMatch(/Namen|E-Mail/);
    expect(validatePasswordStrength('Gutes-Passwort-2026!')).toBeNull();
  });
});

describe('TOTP', () => {
  it('akzeptiert gültigen Code und lehnt falschen ab', () => {
    const secret = generateTotpSecret();
    const totp = new TOTP({ algorithm: 'SHA1', digits: 6, period: 30, secret: Secret.fromBase32(secret) });
    expect(verifyTotp(secret, totp.generate(), 'a@b.de')).toBe(true);
    expect(verifyTotp(secret, '000000', 'a@b.de')).toBe(totp.generate() === '000000');
    expect(verifyTotp(secret, 'abcdef', 'a@b.de')).toBe(false);
  });
  it('Wiederherstellungscodes: Format und Hash', () => {
    const { plain, hashed } = generateRecoveryCodes();
    expect(plain).toHaveLength(8);
    expect(plain[0]).toMatch(/^[a-z0-9]{4}-[a-z0-9]{4}$/);
    expect(hashRecoveryCode(plain[0].toUpperCase())).toBe(hashed[0]);
  });
});
