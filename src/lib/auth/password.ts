import 'server-only';
import { hashPassword, verifyPassword } from './hash';

export { hashPassword, verifyPassword };
export { validatePasswordStrength } from './strength';

/** Dummy-Hash, damit die Antwortzeit bei unbekannten Benutzern nicht verrät, ob ein Konto existiert. */
let dummy: Promise<string> | undefined;
export async function dummyVerify(password: string) {
  dummy ??= hashPassword('dummy-password-for-timing');
  await verifyPassword(await dummy, password);
}
