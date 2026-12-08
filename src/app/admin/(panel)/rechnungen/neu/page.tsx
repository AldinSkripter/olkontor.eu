import { randomUUID } from 'node:crypto';
import Link from 'next/link';
import { requireAdmin } from '@/lib/auth/session';
import { isSmtpConfigured } from '@/lib/settings';
import { addDays, todayKey } from '@/lib/services/pickups-logic';
import { getInvoiceSetup } from '@/lib/services/invoices';
import { Notice, PageHeader } from '@/components/admin/ui';
import { InvoiceForm } from './InvoiceForm';

export const metadata = { title: 'Rechnung ausstellen' };

export default async function NewInvoicePage() {
  await requireAdmin();
  const [{ company, bank, missing }, smtpConfigured] = await Promise.all([getInvoiceSetup(), isSmtpConfigured()]);
  const today = todayKey();
  return (
    <>
      <PageHeader title="Rechnung ausstellen" back={{ href: '/admin/rechnungen', label: 'Rechnungen' }} />
      {!!missing.length && (
        <Notice tone="warn">
          {missing.join(' ')} <Link className="font-bold underline" href="/admin/einstellungen?gruppe=legal">Rechtliche Angaben öffnen</Link>
        </Notice>
      )}
      <InvoiceForm id={randomUUID()} today={today} defaultDueOn={addDays(today, 14)} smallBusiness={company.smallBusiness} smtpConfigured={smtpConfigured} bankReady={!!bank} />
    </>
  );
}
