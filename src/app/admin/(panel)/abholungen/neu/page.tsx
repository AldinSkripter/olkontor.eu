import { notFound } from 'next/navigation';
import { PageHeader, Card, Notice } from '@/components/admin/ui';
import { requireUser } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { customerOptions } from '@/lib/services/offers';
import { addDays, berlinToDate, parseDayKey, toInputDateTime, todayKey } from '@/lib/services/pickups-logic';
import { PickupForm } from '../PickupForm';

export const metadata = { title: 'Neue Abholung' };

export default async function NewPickupPage({ searchParams }: { searchParams: Promise<{ kunde?: string }> }) {
  await requireUser();
  const { kunde } = await searchParams;
  const customers = await customerOptions();
  const preset = kunde ? await db.customer.findUnique({ where: { id: kunde } }) : null;
  if (kunde && !preset) notFound();
  if (preset && !customers.some((c) => c.id === preset.id)) {
    customers.unshift({ id: preset.id, label: `${preset.companyName} (${preset.customerNumber})`, street: preset.street ?? '', postalCode: preset.postalCode ?? '', city: preset.city ?? '' });
  }
  // Vorschlag: morgen, 08:00 Uhr (Berliner Zeit)
  const t = parseDayKey(addDays(todayKey(), 1))!;
  const tomorrow = berlinToDate(t.y, t.m, t.d, 8, 0);
  return (
    <>
      <PageHeader title="Neue Abholung" back={{ href: '/admin/abholungen', label: 'Abholungen' }} />
      {customers.length === 0 && (
        <Notice tone="warn">
          Es gibt noch keine Kunden. Legen Sie zuerst unter „Kunden“ einen Kunden an, oder warten Sie auf eine Anfrage über die Website.
        </Notice>
      )}
      <Card className="max-w-3xl">
        <PickupForm
          customers={customers}
          cancelHref="/admin/abholungen"
          values={{
            customerId: preset?.id,
            street: preset?.street ?? '',
            postalCode: preset?.postalCode ?? '',
            city: preset?.city ?? '',
            estimatedLiters: preset?.estimatedLiters ?? null,
            containerCount: preset?.containerCount ?? null,
            scheduledAt: toInputDateTime(tomorrow),
            status: 'GEPLANT',
          }}
        />
      </Card>
    </>
  );
}
