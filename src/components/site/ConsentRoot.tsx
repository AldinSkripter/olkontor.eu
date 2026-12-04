import type { ReactNode } from 'react';
import { ConsentProvider } from '@/components/consent/ConsentProvider';
import { consentSystemActive, type ConsentConfig } from '@/lib/consent';
import { getCompany, getMarketing, getSettings } from '@/lib/settings';

/**
 * Hängt Cookie-Hinweis, Einstellungsdialog und die Tracking-Brücke ein.
 * Standard: immer sichtbar (Einstellung „Cookie-Hinweis immer anzeigen“). Ist sie aus, erscheint der Hinweis nur,
 * wenn Marketing/Tracking (mit gültiger ID) oder Google Maps aktiv sind. Google-Skripte werden unabhängig davon
 * erst nach Einwilligung und nur bei aktiviertem Marketing geladen.
 */
export async function ConsentRoot({ children }: { children: ReactNode }) {
  const [marketing, company, settings] = await Promise.all([getMarketing(), getCompany(), getSettings()]);
  const config: ConsentConfig = {
    ...marketing,
    always: settings['privacy.consentAlways'] !== false,
    maps: company.mapsEnabled,
  };
  if (!consentSystemActive(config)) return <>{children}</>;
  return <ConsentProvider config={config}>{children}</ConsentProvider>;
}
