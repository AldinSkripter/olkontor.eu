'use client';

import { useCallback, useState } from 'react';
import { AdminForm, AInput, ASelect, SubmitButton } from '@/components/admin/AdminForm';
import type { ActionState } from '@/lib/admin/form';
import { changePasswordAction, confirmTotpAction, createUserAction, disableTotpAction, startTotpAction } from '@/app/admin/(panel)/sicherheit/actions';

type Action = (prev: ActionState, fd: FormData) => Promise<ActionState>;

/** Umhüllt eine Server Action, damit das Ergebnis (z. B. data) außerhalb des Formulars angezeigt werden kann. */
function useCapture(action: Action): [Action, ActionState | null] {
  const [result, setResult] = useState<ActionState | null>(null);
  const wrapped = useCallback<Action>(async (prev, fd) => {
    const s = await action(prev, fd);
    setResult(s);
    return s;
  }, [action]);
  return [wrapped, result];
}

export function ChangePasswordForm() {
  return (
    <AdminForm action={changePasswordAction} resetOnSuccess className="max-w-md space-y-4">
      <AInput name="current" label="Aktuelles Passwort" type="password" autoComplete="current-password" required />
      <AInput name="password" label="Neues Passwort" type="password" autoComplete="new-password" required hint="Mindestens 12 Zeichen, drei Zeichenarten, ohne Ihren Namen oder Ihre E-Mail-Adresse." />
      <AInput name="password2" label="Neues Passwort wiederholen" type="password" autoComplete="new-password" required />
      <SubmitButton>Passwort ändern</SubmitButton>
    </AdminForm>
  );
}

export function TotpPanel({ enabled, recoveryLeft }: { enabled: boolean; recoveryLeft: number }) {
  const [startAction, started] = useCapture(startTotpAction);
  const [confirmAction, confirmed] = useCapture(confirmTotpAction);
  const [disableAction, disabled] = useCapture(disableTotpAction);

  const codes = (confirmed?.data?.codes as string[] | undefined) ?? null;
  const setup = started?.ok ? (started.data as { qr: string; secret: string }) : null;

  if (codes) {
    return (
      <div className="space-y-4">
        <p role="status" className="border-l-4 border-gold-500 bg-gold-50 p-3 text-sm font-semibold">Zwei-Faktor-Authentifizierung ist jetzt aktiv.</p>
        <div>
          <p className="a-label">Wiederherstellungscodes – nur jetzt sichtbar</p>
          <p className="mb-2 text-sm text-ink-700">Bewahren Sie diese Codes sicher auf (z. B. im Passwortmanager). Jeder Code funktioniert einmalig, falls Sie keinen Zugriff auf die Authenticator-App haben.</p>
          <ul className="grid max-w-md grid-cols-2 gap-2 font-mono text-sm">
            {codes.map((c) => <li key={c} className="border border-ink-300 bg-white px-3 py-2">{c}</li>)}
          </ul>
        </div>
        <button type="button" className="btn btn-dark btn-sm" onClick={() => window.location.reload()}>Gespeichert – fertig</button>
      </div>
    );
  }

  if (enabled && !disabled?.ok) {
    return (
      <div className="space-y-4">
        <p className="text-sm"><strong>Status: aktiv.</strong> Noch {recoveryLeft} Wiederherstellungscode(s) verfügbar.</p>
        <AdminForm action={disableAction} className="max-w-md space-y-3 border-t border-ink-100 pt-4">
          <AInput name="password" label="Zum Deaktivieren Passwort bestätigen" type="password" autoComplete="current-password" required />
          <SubmitButton className="btn btn-danger btn-sm">2FA deaktivieren</SubmitButton>
        </AdminForm>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {disabled?.ok && <p role="status" className="border-l-4 border-gold-500 bg-gold-50 p-3 text-sm font-semibold">2FA wurde deaktiviert.</p>}
      {!setup ? (
        <AdminForm action={startAction} className="space-y-3" quiet>
          <p className="text-sm text-ink-700">Schützen Sie Ihr Konto zusätzlich mit einer Authenticator-App (z. B. Google Authenticator, Microsoft Authenticator, Aegis).</p>
          <SubmitButton pendingLabel="Wird vorbereitet …">2FA einrichten</SubmitButton>
        </AdminForm>
      ) : (
        <div className="grid gap-5 md:grid-cols-[auto_1fr]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={setup.qr} alt="QR-Code für die Authenticator-App" width={220} height={220} className="border border-ink-200" />
          <div className="space-y-3">
            <ol className="list-decimal space-y-1 pl-5 text-sm text-ink-700">
              <li>QR-Code mit der Authenticator-App scannen.</li>
              <li>Alternativ den Schlüssel manuell eingeben: <code className="break-all rounded-sm bg-ivory-200 px-1.5 py-0.5 text-xs">{setup.secret}</code></li>
              <li>Den angezeigten 6-stelligen Code zur Bestätigung eingeben.</li>
            </ol>
            <AdminForm action={confirmAction} className="max-w-xs space-y-3">
              <AInput name="code" label="6-stelliger Code" inputMode="numeric" autoComplete="one-time-code" required />
              <SubmitButton pendingLabel="Prüfe …">Bestätigen und aktivieren</SubmitButton>
            </AdminForm>
          </div>
        </div>
      )}
    </div>
  );
}

export function CreateUserForm() {
  const [action, result] = useCapture(createUserAction);
  const link = result?.ok ? (result.data?.link as string | undefined) : undefined;
  return (
    <div className="space-y-4">
      <AdminForm action={action} resetOnSuccess className="grid gap-4 md:grid-cols-2 xl:grid-cols-[1fr_1fr_12rem_auto] xl:items-start">
        <AInput name="name" label="Name" required />
        <AInput name="email" label="E-Mail-Adresse" type="email" required />
        <ASelect name="role" label="Rolle" defaultValue="EDITOR" options={[{ value: 'EDITOR', label: 'Redakteur' }, { value: 'ADMIN', label: 'Administrator' }]} />
        <div className="xl:pt-[1.45rem]"><SubmitButton pendingLabel="Wird angelegt …">Einladen</SubmitButton></div>
      </AdminForm>
      {link && (
        <div className="border-l-4 border-gold-600 bg-gold-50 p-3 text-sm">
          <p className="font-semibold">Einladungslink (nur jetzt sichtbar):</p>
          <input readOnly value={link} aria-label="Einladungslink" onFocus={(e) => e.currentTarget.select()} className="a-input mt-2 font-mono text-xs" />
        </div>
      )}
    </div>
  );
}
