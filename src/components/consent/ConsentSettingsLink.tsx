'use client';

import { useConsent } from './ConsentProvider';

/** Footer-Link zum Ändern/Widerrufen der Einwilligung. Rendert nur, wenn das Consent-System aktiv ist. */
export function ConsentSettingsLink({ className }: { className?: string }) {
  const { active, openSettings } = useConsent();
  if (!active) return null;
  return (
    <button type="button" onClick={openSettings} className={className}>
      Cookie-Einstellungen
    </button>
  );
}
