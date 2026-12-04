import Link from 'next/link';
import type { Metadata } from 'next';
import { requireAdmin } from '@/lib/auth/session';
import { Card, Notice, PageHeader } from '@/components/admin/ui';
import { CUSTOMER_CSV_COLUMNS } from '@/lib/services/csv';
import { ImportClient } from './ImportClient';

export const metadata: Metadata = { title: 'Kunden importieren' };

export default async function ImportPage() {
  await requireAdmin();
  return (
    <>
      <PageHeader
        back={{ href: '/admin/kunden', label: 'Alle Kunden' }}
        title="Kunden per CSV importieren"
        description="Datei prüfen, Vorschau kontrollieren, dann bestätigen. Fehlerhafte Zeilen und Duplikate werden nicht importiert."
      />
      <Notice>
        Erwartet wird eine CSV-Datei (UTF-8, Trennzeichen Semikolon, Komma oder Tabulator), bis 2 MB und 2000 Zeilen. Pflichtspalte ist <strong>Firmenname</strong>. Als Duplikat gilt eine gleiche E-Mail-Adresse oder die gleiche Kombination aus Firmenname und PLZ.
        Importierte Kontakte erhalten neue Kundennummern. Eine Vorlage erhalten Sie über den{' '}
        <Link href="/admin/kunden/export" className="font-bold underline">
          CSV-Export
        </Link>
        .
      </Notice>
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Card title="Datei hochladen">
          <ImportClient />
        </Card>
        <Card title="Unterstützte Spalten">
          <ul className="space-y-1 text-sm">
            {CUSTOMER_CSV_COLUMNS.filter((c) => c.key !== 'customerNumber' && c.key !== 'createdAt').map((c) => (
              <li key={c.key} className={c.key === 'companyName' ? 'font-bold' : ''}>
                {c.header}
                {c.key === 'companyName' && ' (Pflicht)'}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-ink-600">
            Betriebsart, Status, Quelle, Sammelbehälter und Abholfrequenz werden mit den Bezeichnungen aus dem System erwartet (z. B. „Restaurant“, „Aktiver Kunde“, „Ja“). Datumsangaben im Format TT.MM.JJJJ.
          </p>
        </Card>
      </div>
    </>
  );
}
