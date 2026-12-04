'use client';

import { AdminForm, AInput, SubmitButton } from '@/components/admin/AdminForm';
import { resetPasswordAction } from '../../actions';

export function ResetForm({ token }: { token: string }) {
  return (
    <AdminForm action={resetPasswordAction}>
      <input type="hidden" name="token" value={token} />
      <AInput name="password" label="Neues Passwort" type="password" autoComplete="new-password" required hint="Mindestens 12 Zeichen, drei Zeichenarten." />
      <AInput name="password2" label="Passwort wiederholen" type="password" autoComplete="new-password" required />
      <SubmitButton className="btn btn-primary w-full">Passwort speichern</SubmitButton>
    </AdminForm>
  );
}
