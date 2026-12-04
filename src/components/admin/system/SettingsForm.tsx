'use client';

import { ACheckbox, AdminForm, AInput, ASelect, ATextarea, SubmitButton } from '@/components/admin/AdminForm';
import { saveGroupAction } from '@/app/admin/(panel)/einstellungen/actions';
import type { SettingDef, SettingGroupId } from '@/lib/settings-defs';

export type SettingsValues = Record<string, string | number | boolean | null>;

/** Formular einer Einstellungsgruppe, erzeugt aus den Definitionen. Geheime Werte werden nie vorbelegt. */
export function SettingsForm({ group, defs, values, submitLabel = 'Speichern' }: { group: SettingGroupId; defs: SettingDef[]; values: SettingsValues; submitLabel?: string }) {
  return (
    <AdminForm action={saveGroupAction} className="space-y-5">
      <input type="hidden" name="group" value={group} />
      <div className="grid gap-5 md:grid-cols-2">
        {defs.map((d) => {
          const v = values[d.key];
          const common = { name: d.key, label: d.label, hint: d.help };
          if (d.type === 'bool') {
            return <ACheckbox key={d.key} name={d.key} label={d.label} hint={d.help} defaultChecked={v === true} className="md:col-span-2" />;
          }
          if (d.type === 'textarea') {
            return <ATextarea key={d.key} {...common} defaultValue={typeof v === 'string' ? v : ''} rows={3} className="md:col-span-2" />;
          }
          if (d.type === 'select') {
            return <ASelect key={d.key} {...common} defaultValue={String(v ?? d.default ?? '')} options={d.options ?? []} />;
          }
          if (d.type === 'password') {
            const isSet = v === '__SET__';
            return (
              <div key={d.key} className="space-y-2">
                <AInput {...common} type="password" autoComplete="new-password" defaultValue="" placeholder={isSet ? '••••••••  (gespeichert – leer lassen = unverändert)' : ''} hint={d.help ?? 'Wird verschlüsselt gespeichert und nie wieder angezeigt.'} />
                {isSet && <ACheckbox name={`${d.key}__clear`} label="Gespeichertes Passwort löschen" />}
              </div>
            );
          }
          return (
            <AInput
              key={d.key}
              {...common}
              type={d.type === 'number' ? 'number' : d.type === 'email' ? 'email' : 'text'}
              defaultValue={v === null || v === undefined || v === false ? '' : String(v)}
              placeholder={d.placeholder}
              required={['company.name', 'company.street', 'company.postalCode', 'company.city', 'company.country', 'company.phone', 'company.phoneHref'].includes(d.key)}
            />
          );
        })}
      </div>
      <SubmitButton>{submitLabel}</SubmitButton>
    </AdminForm>
  );
}
