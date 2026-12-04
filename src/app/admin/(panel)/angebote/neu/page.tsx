import { notFound } from 'next/navigation';
import { Card, PageHeader, Notice } from '@/components/admin/ui';
import { requireUser } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { customerOptions } from '@/lib/services/offers';
import { defaultValidUntil } from '@/lib/services/offers-logic';
import { toInputDate } from '@/lib/services/pickups-logic';
import { MONTHLY_VOLUME_LABEL, PICKUP_PREFERENCE_LABEL } from '@/lib/labels';
import { OfferForm } from '../OfferForm';

export const metadata = { title: 'Neues Angebot' };

export default async function NewOfferPage({ searchParams }: { searchParams: Promise<{ kunde?: string; anfrage?: string }> }) {
  await requireUser();
  const sp = await searchParams;
  const inquiry = sp.anfrage ? await db.inquiry.findUnique({ where: { id: sp.anfrage } }) : null;
  if (sp.anfrage && !inquiry) notFound();
  const customerId = sp.kunde ?? inquiry?.customerId ?? undefined;
  const customers = await customerOptions();
  const preset = customerId ? await db.customer.findUnique({ where: { id: customerId } }) : null;
  if (customerId && !preset) notFound();
  if (preset && !customers.some((c) => c.id === preset.id)) {
    customers.unshift({ id: preset.id, label: `${preset.companyName} (${preset.customerNumber})`, street: preset.street ?? '', postalCode: preset.postalCode ?? '', city: preset.city ?? '' });
  }
  const now = new Date();
  return (
    <>
      <PageHeader
        title="Neues Angebot"
        back={{ href: '/admin/angebote', label: 'Angebote' }}
        description={inquiry ? `Vorbelegt aus Anfrage ${inquiry.requestNumber}.` : undefined}
      />
      {customers.length === 0 && <Notice tone="warn">Es gibt noch keine Kunden. Kunden entstehen automatisch aus Anfragen oder werden unter „Kunden“ angelegt.</Notice>}
      <Card className="max-w-3xl">
        <OfferForm
          customers={customers}
          cancelHref="/admin/angebote"
          values={{
            inquiryId: inquiry?.id,
            customerId: preset?.id,
            offerDate: toInputDate(now),
            validUntil: toInputDate(defaultValidUntil(now)),
            oilType: inquiry?.oilType ?? '',
            estimatedQuantity: inquiry ? `${MONTHLY_VOLUME_LABEL[inquiry.monthlyVolume]} pro Monat (Angabe des Kunden)` : preset?.estimatedLiters ? `ca. ${preset.estimatedLiters} Liter pro Monat` : '',
            pickupAgreement: inquiry ? `Gewünscht: ${PICKUP_PREFERENCE_LABEL[inquiry.pickupPreference]}. Termine stimmen wir telefonisch mit Ihnen ab.` : '',
          }}
        />
      </Card>
    </>
  );
}
