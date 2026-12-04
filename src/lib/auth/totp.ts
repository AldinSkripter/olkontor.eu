import 'server-only';
import { Secret, TOTP } from 'otpauth';
import QRCode from 'qrcode';
import { decrypt, encrypt, randomToken, sha256 } from '@/lib/crypto';

const ISSUER = 'Öl-Kontor Admin';

function totp(secretBase32: string, label: string) {
  return new TOTP({ issuer: ISSUER, label, algorithm: 'SHA1', digits: 6, period: 30, secret: Secret.fromBase32(secretBase32) });
}

export function generateTotpSecret(): string {
  return new Secret({ size: 20 }).base32;
}

export function encryptTotpSecret(base32: string) {
  return encrypt(base32, 'totp');
}

export function decryptTotpSecret(enc: string) {
  return decrypt(enc, 'totp');
}

export async function totpSetupData(base32: string, email: string) {
  const uri = totp(base32, email).toString();
  const qr = await QRCode.toDataURL(uri, { margin: 1, width: 220, color: { dark: '#191919', light: '#FFFFFF' } });
  return { uri, qr };
}

export function verifyTotp(base32: string, token: string, email: string): boolean {
  const clean = token.replace(/\s/g, '');
  if (!/^\d{6}$/.test(clean)) return false;
  return totp(base32, email).validate({ token: clean, window: 1 }) !== null;
}

/** 8 Einmal-Wiederherstellungscodes; gespeichert wird nur der Hash. */
export function generateRecoveryCodes(): { plain: string[]; hashed: string[] } {
  const plain = Array.from({ length: 8 }, () => {
    const t = randomToken(6).replace(/[-_]/g, 'x').slice(0, 8).toLowerCase();
    return `${t.slice(0, 4)}-${t.slice(4)}`;
  });
  return { plain, hashed: plain.map((c) => sha256(c)) };
}

export function hashRecoveryCode(code: string) {
  return sha256(code.trim().toLowerCase());
}
