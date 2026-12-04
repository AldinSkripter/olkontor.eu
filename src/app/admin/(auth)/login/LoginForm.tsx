'use client';

import { AdminForm, SubmitButton } from '@/components/admin/AdminForm';
import { AuthField } from '@/components/admin/AuthField';
import { IconLock, IconMail } from '@/components/ui/icons';
import { loginAction } from '../actions';

export function LoginForm() {
  return (
    <AdminForm action={loginAction} className="space-y-5">
      <AuthField name="email" label="E-Mail-Adresse" type="email" icon={<IconMail width={20} height={20} />} autoComplete="username" required autoFocus />
      <AuthField name="password" label="Passwort" type="password" icon={<IconLock width={20} height={20} />} autoComplete="current-password" required />
      <SubmitButton className="btn btn-primary w-full" pendingLabel="Anmeldung …">
        Anmelden
      </SubmitButton>
    </AdminForm>
  );
}
