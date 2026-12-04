'use client';

import { AdminForm, AInput, SubmitButton } from '@/components/admin/AdminForm';
import { verify2faAction } from '../../actions';

export function TwoFactorForm() {
  return (
    <AdminForm action={verify2faAction}>
      <AInput name="code" label="Code" autoComplete="one-time-code" required autoFocus />
      <SubmitButton className="btn btn-primary w-full" pendingLabel="Prüfe …">
        Bestätigen
      </SubmitButton>
    </AdminForm>
  );
}
