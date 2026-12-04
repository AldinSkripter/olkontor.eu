/** Passwortrichtlinie (ohne Server-Abhängigkeiten, auch in Skripten nutzbar). */
const COMMON = new Set([
  'password', 'passwort', 'admin', 'administrator', '12345678', '123456789', 'qwertz123', 'qwerty123',
  'oelkontor', 'oel-kontor', 'öl-kontor', 'welcome1', 'passwort1', 'letmein1',
]);

/** Passwortrichtlinie: min. 12 Zeichen, keine einfachen Muster. */
export function validatePasswordStrength(pw: string, context: string[] = []): string | null {
  if (pw.length < 12) return 'Das Passwort muss mindestens 12 Zeichen lang sein.';
  if (pw.length > 200) return 'Das Passwort ist zu lang.';
  const lower = pw.toLowerCase();
  if (COMMON.has(lower)) return 'Dieses Passwort ist zu einfach.';
  if (/^(.)\1+$/.test(pw)) return 'Das Passwort darf nicht nur aus einem Zeichen bestehen.';
  const classes = [/[a-zäöüß]/, /[A-ZÄÖÜ]/, /\d/, /[^A-Za-z0-9äöüÄÖÜß]/].filter((r) => r.test(pw)).length;
  if (classes < 3) return 'Bitte kombinieren Sie mindestens drei Zeichenarten (Groß-/Kleinbuchstaben, Ziffern, Sonderzeichen).';
  for (const c of context) {
    if (c && c.length >= 4 && lower.includes(c.toLowerCase())) return 'Das Passwort darf Ihren Namen oder Ihre E-Mail-Adresse nicht enthalten.';
  }
  return null;
}
