'use client';

import { AdminForm, AInput, SubmitButton } from '@/components/admin/AdminForm';
import { testSmtpAction } from '@/app/admin/(panel)/einstellungen/actions';

export function SmtpTestForm({ defaultTo }: { defaultTo: string }) {
  return (
    <AdminForm action={testSmtpAction} className="space-y-4">
      <AInput name="to" label="Testnachricht senden an (optional)" type="email" defaultValue={defaultTo} hint="Leer lassen, um nur die Verbindung und Anmeldung zu prüfen. Es werden die zuletzt GESPEICHERTEN Einstellungen verwendet." />
      <SubmitButton className="btn btn-outline btn-sm" pendingLabel="Teste Verbindung …">
        SMTP testen
      </SubmitButton>
    </AdminForm>
  );
}
