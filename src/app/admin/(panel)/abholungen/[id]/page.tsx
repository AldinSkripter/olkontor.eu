import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Badge, Card, DefList, Flash, Notice, PageHeader } from '@/components/admin/ui';
import { ConfirmButton } from '@/components/admin/ConfirmButton';
import { requireUser } from '@/lib/auth/session';
import { customerOptions } from '@/lib/services/offers';
import { customerHistory, getPickup, pickupMailContext, previousTermFromAudit } from '@/lib/services/pickups';
import { formatDateTime, formatEuro, formatLiters, toInputDateTime } from '@/lib/services/pickups-logic';
import { PICKUP_STATUS_LABEL } from '@/lib/labels';
import { PickupForm } from '../PickupForm';
import { PickupMailCard } from '../PickupMailCard';
import { deletePickupAction, quickStatusAction } from '../actions';

const TONE: Record<string, 'gold' | 'dark' | 'blue' | 'red' | 'neutral'> = { GEPLANT: 'gold', BESTAETIGT: 'dark', ABGESCHLOSSEN: 'neutral', VERSCHOBEN: 'blue', STORNIERT: 'red' };

export default async function PickupDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; fehler?: string }> }) {
  await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const pickup = await getPickup(id);
  if (!pickup) notFound();

  const customers = await customerOptions();
  if (!customers.some((c) => c.id === pickup.customerId)) {
    customers.unshift({ id: pickup.customerId, label: `${pickup.customer.companyName} (${pickup.customer.customerNumber})`, street: pickup.customer.street ?? '', postalCode: pickup.customer.postalCode ?? '', city: pickup.customer.city ?? '' });
  }
  const previousTerm = await previousTermFromAudit(id);
  const [confirmed, changed, history] = await Promise.all([
    pickupMailContext(id, 'confirmed'),
    pickupMailContext(id, 'changed', previousTerm),
    customerHistory(pickup.customerId),
  ]);
  const blockers = confirmed?.blockers ?? [];
  const toPreview = (c: typeof confirmed) => ({ subject: c!.tpl.subject, body: c!.tpl.body, text: c!.preview.text, renderedSubject: c!.preview.subject });

  const p = pickup;
  const address = [p.street, [p.postalCode, p.city].filter(Boolean).join(' ')].filter(Boolean).join(', ');

  return (
    <>
      <PageHeader
        title={`Abholung ${p.pickupNumber}`}
        back={{ href: '/admin/abholungen', label: 'Abholungen' }}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <Badge tone={TONE[p.status]}>{PICKUP_STATUS_LABEL[p.status]}</Badge>
            <span>{formatDateTime(p.scheduledAt)}</span>
            <span aria-hidden="true">·</span>
            <Link href={`/admin/kunden/${p.customerId}`} className="font-semibold underline decoration-gold-500 decoration-2 underline-offset-2">{p.customer.companyName}</Link>
          </span>
        }
        actions={
          <>
            {p.status === 'GEPLANT' && (
              <form action={quickStatusAction}>
                <input type="hidden" name="id" value={p.id} />
                <input type="hidden" name="status" value="BESTAETIGT" />
                <button type="submit" className="btn btn-dark btn-sm">Bestätigen</button>
              </form>
            )}
            {(p.status === 'VERSCHOBEN' || p.status === 'STORNIERT') && (
              <form action={quickStatusAction}>
                <input type="hidden" name="id" value={p.id} />
                <input type="hidden" name="status" value="GEPLANT" />
                <button type="submit" className="btn btn-outline btn-sm">Wieder einplanen</button>
              </form>
            )}
            {p.status !== 'STORNIERT' && p.status !== 'ABGESCHLOSSEN' && (
              <ConfirmButton action={quickStatusAction} hidden={{ id: p.id, status: 'STORNIERT' }} title="Abholung stornieren?" text="Die Abholung bleibt in der Historie erhalten, wird aber als storniert geführt." confirmLabel="Stornieren" danger>
                Stornieren
              </ConfirmButton>
            )}
            {p.status !== 'ABGESCHLOSSEN' && (
              <ConfirmButton action={deletePickupAction} hidden={{ id: p.id }} title="Abholung löschen?" text="Der Eintrag wird endgültig entfernt. Zur Dokumentation empfehlen wir stattdessen „Stornieren“." confirmLabel="Löschen" danger>
                Löschen
              </ConfirmButton>
            )}
          </>
        }
      />
      <Flash ok={sp.ok} error={sp.fehler} />

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Card title="Details bearbeiten">
          <PickupForm
            customers={customers}
            cancelHref="/admin/abholungen"
            values={{
              id: p.id,
              customerId: p.customerId,
              street: p.street ?? '',
              postalCode: p.postalCode ?? '',
              city: p.city ?? '',
              scheduledAt: toInputDateTime(p.scheduledAt),
              estimatedLiters: p.estimatedLiters,
              actualLiters: p.actualLiters,
              containerCount: p.containerCount,
              pricePerLiter: p.pricePerLiter,
              totalAmount: p.totalAmount,
              notes: p.notes,
              status: p.status,
            }}
          />
        </Card>

        <div className="space-y-6">
          <Card title="Kunde">
            <DefList
              rows={[
                ['Kunde', <Link key="c" href={`/admin/kunden/${p.customerId}`} className="font-semibold underline decoration-gold-500 decoration-2 underline-offset-2">{p.customer.companyName}</Link>],
                ['Kundennummer', p.customer.customerNumber],
                ['Ansprechpartner', p.customer.contactPerson],
                ['Telefon', p.customer.phone ? <a key="t" href={`tel:${p.customer.phone.replace(/[^+\d]/g, '')}`} className="underline">{p.customer.phone}</a> : null],
                ['E-Mail', p.customer.email],
                ['Abholadresse', address],
              ]}
            />
          </Card>

          <Card title="E-Mail an den Kunden">
            {blockers.length > 0 ? (
              <Notice tone="warn">
                <p className="font-bold">E-Mail-Versand derzeit nicht möglich:</p>
                <ul className="mt-1 list-disc pl-5">
                  {blockers.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
                {blockers.some((b) => b.startsWith('SMTP')) && (
                  <p className="mt-2"><Link href="/admin/einstellungen" className="font-bold underline">Zu den Einstellungen</Link></p>
                )}
              </Notice>
            ) : (
              confirmed && changed && (
                <PickupMailCard
                  id={p.id}
                  previews={{ confirmed: toPreview(confirmed), changed: toPreview(changed) }}
                  previousTerm={previousTerm}
                  defaultKind={p.status === 'VERSCHOBEN' || previousTerm ? 'changed' : 'confirmed'}
                />
              )
            )}
          </Card>

          <Card title={`Historie – ${p.customer.companyName}`}>
            <p className="mb-3 text-sm text-ink-700">
              {history.summary.completed} abgeschlossen · {formatLiters(history.summary.actual)} · {formatEuro(history.summary.amount)}
            </p>
            <ul className="divide-y divide-ink-100 text-sm">
              {history.items.slice(0, 6).map((h) => (
                <li key={h.id} className="flex items-center justify-between gap-3 py-2">
                  <Link href={`/admin/abholungen/${h.id}`} className={`num-tabular hover:underline ${h.id === p.id ? 'font-bold' : ''}`}>
                    {formatDateTime(h.scheduledAt)}
                  </Link>
                  <span className="flex items-center gap-2">
                    <span className="num-tabular text-ink-600">{formatLiters(h.status === 'ABGESCHLOSSEN' ? h.actualLiters : h.estimatedLiters)}</span>
                    <Badge tone={TONE[h.status]}>{PICKUP_STATUS_LABEL[h.status]}</Badge>
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm">
              <Link href={`/admin/abholungen?kunde=${p.customerId}`} className="font-bold underline decoration-gold-500 decoration-2 underline-offset-2">
                Gesamte Historie ansehen
              </Link>
            </p>
          </Card>
        </div>
      </div>
    </>
  );
}
