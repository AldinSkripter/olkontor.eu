'use client';

import { AdminForm, AInput, SubmitButton } from '@/components/admin/AdminForm';
import { forgotPasswordAction } from '../actions';

export function ForgotForm() {
  return (
    <AdminForm action={forgotPasswordAction}>
      <AInput name="email" label="E-Mail-Adresse" type="email" autoComplete="username" required />
      <SubmitButton className="btn btn-primary w-full" pendingLabel="Wird gesendet …">
        Link anfordern
      </SubmitButton>
    </AdminForm>
  );
}
