import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/session';
import { Card, PageHeader } from '@/components/admin/ui';
import { CustomerForm } from '../CustomerForm';
import { createCustomerAction } from '../actions';

export const metadata: Metadata = { title: 'Kunde anlegen' };

export default async function NewCustomerPage() {
  await requireUser();
  return (
    <>
      <PageHeader
        back={{ href: '/admin/kunden', label: 'Alle Kunden' }}
        title="Kunde / Interessent anlegen"
        description="Für Betriebe, die noch keine Anfrage über die Website gestellt haben (Direktakquise). Danach können Sie Kontakte, Notizen und Termine erfassen."
      />
      <Card>
        <CustomerForm action={createCustomerAction} submitLabel="Kunde anlegen" />
      </Card>
    </>
  );
}
