import type { Metadata } from 'next';
import { requireAdmin } from '@/lib/auth/session';
import { getSettings } from '@/lib/settings';
import { PageHeader, Card, Notice } from '@/components/admin/ui';
import { MaintenanceForm } from './MaintenanceForm';

export const metadata: Metadata = { title: 'Wartungsmodus' };

export default async function MaintenancePageAdmin() {
  await requireAdmin();
  const s = await getSettings();
  return (
    <>
      <PageHeader title="Wartungsmodus" description="Schalten Sie die öffentliche Website während Arbeiten auf eine professionelle Wartungsseite um." />
      {s['maintenance.enabled'] === true && (
        <Notice tone="warn">
          <strong>Der Wartungsmodus ist aktiv.</strong> Besucher sehen die Wartungsseite. Vergessen Sie nicht, ihn nach den Arbeiten wieder auszuschalten.
        </Notice>
      )}
      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Card title="Einstellungen">
          <MaintenanceForm
            enabled={s['maintenance.enabled'] === true}
            title={String(s['maintenance.title'] ?? '')}
            message={String(s['maintenance.message'] ?? '')}
            until={String(s['maintenance.until'] ?? '')}
          />
        </Card>
        <Card title="Hinweise">
          <ul className="list-disc space-y-2 pl-5 text-sm text-ink-700">
            <li>Die Wartungsseite zeigt Logo, Fass-Illustration, Ihre Nachricht sowie Telefonnummer und E-Mail-Adresse aus den Einstellungen.</li>
            <li>Status 503 mit „Retry-After“ signalisiert Suchmaschinen eine vorübergehende Unterbrechung – Rankings bleiben erhalten.</li>
            <li>Anfrage- und Kontaktformulare sind während der Wartung gesperrt; Interessenten sehen Telefon und E-Mail.</li>
            <li>Gilt nach spätestens wenigen Sekunden. Der Admin-Bereich ist nie betroffen.</li>
          </ul>
        </Card>
      </div>
    </>
  );
}
