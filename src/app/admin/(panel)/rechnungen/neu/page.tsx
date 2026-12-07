import { randomUUID } from 'node:crypto';
import Link from 'next/link';
import { requireAdmin } from '@/lib/auth/session';
import { todayKey } from '@/lib/services/pickups-logic';
import { getInvoiceSetup } from '@/lib/services/invoices';
import { Card, Notice, PageHeader } from '@/components/admin/ui';
import { InvoiceForm } from './InvoiceForm';

export const metadata = { title: 'Rechnung ausstellen' };

export default async function NewInvoicePage() {
  await requireAdmin();
  const { company, bank, missing } = await getInvoiceSetup();
  return (
    <>
      <PageHeader title="Rechnung ausstellen" back={{ href: '/admin/rechnungen', label: 'Rechnungen' }} />
      {!!missing.length && (
        <Notice tone="warn">
          {missing.join(' ')} <Link className="font-bold underline" href="/admin/einstellungen?gruppe=legal">Rechtliche Angaben öffnen</Link>
        </Notice>
      )}
      {!bank && (
        <Notice tone="warn">
          Offene Rechnungen benötigen eine Bankverbindung. <Link className="font-bold underline" href="/admin/einstellungen?gruppe=billing">Bankdaten hinterlegen</Link>
        </Notice>
      )}
      <Card><InvoiceForm id={randomUUID()} today={todayKey()} smallBusiness={company.smallBusiness} /></Card>
    </>
  );
}
