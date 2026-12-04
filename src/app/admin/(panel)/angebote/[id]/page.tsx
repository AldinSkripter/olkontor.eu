import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Badge, Card, DefList, Flash, Notice, PageHeader } from '@/components/admin/ui';
import { ConfirmButton } from '@/components/admin/ConfirmButton';
import { requireUser } from '@/lib/auth/session';
import { OFFER_STATUS_LABEL } from '@/lib/labels';
import { customerOptions, getOffer, sendBlockers } from '@/lib/services/offers';
import { formatDate, toInputDate } from '@/lib/services/pickups-logic';
import { getDocumentReadiness } from '@/lib/settings';
import { OfferForm } from '../OfferForm';
import { deleteOfferAction, duplicateAction, outcomeAction, sendOfferAction } from '../actions';
import { OFFER_TONE } from '../tone';

export default async function OfferDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; fehler?: string }> }) {
  await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const offer = await getOffer(id);
  if (!offer) notFound();
  const isDraft = offer.status === 'ENTWURF';
  const [readiness, blockers] = await Promise.all([getDocumentReadiness(), isDraft ? sendBlockers(id) : Promise.resolve([])]);
  const customers = isDraft ? await customerOptions() : [];
  if (isDraft && !customers.some((c) => c.id === offer.customerId)) {
    customers.unshift({ id: offer.customerId, label: `${offer.customer.companyName} (${offer.customer.customerNumber})`, street: '', postalCode: '', city: '' });
  }
  const pdfBase = `/api/admin/angebote/${offer.id}/pdf`;

  return (
    <>
      <PageHeader
        title={`Angebot ${offer.offerNumber}`}
        back={{ href: '/admin/angebote', label: 'Angebote' }}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <Badge tone={OFFER_TONE[offer.displayStatus]}>{OFFER_STATUS_LABEL[offer.displayStatus]}</Badge>
            <Link href={`/admin/kunden/${offer.customerId}`} className="font-semibold underline decoration-gold-500 decoration-2 underline-offset-2">{offer.customer.companyName}</Link>
            {offer.inquiry && (
              <>
                <span aria-hidden="true">·</span>
                <Link href={`/admin/anfragen/${offer.inquiry.id}`} className="underline">Anfrage {offer.inquiry.requestNumber}</Link>
              </>
            )}
          </span>
        }
        actions={
          <>
            <Link href={`/admin/angebote/${offer.id}/vorschau`} className="btn btn-outline btn-sm">Vorschau</Link>
            <a href={`${pdfBase}?vorschau=1`} target="_blank" rel="noopener" className="btn btn-outline btn-sm">PDF ansehen</a>
            {readiness.ready ? (
              <a href={`${pdfBase}?download=1`} className="btn btn-outline btn-sm">PDF herunterladen</a>
            ) : (
              <span className="btn btn-outline btn-sm" aria-disabled="true" title="Gesperrt, bis die Firmendaten vollständig sind">PDF herunterladen (gesperrt)</span>
            )}
            <form action={duplicateAction}>
              <input type="hidden" name="id" value={offer.id} />
              <button type="submit" className="btn btn-outline btn-sm">Duplizieren</button>
            </form>
            {isDraft && (
              <ConfirmButton action={deleteOfferAction} hidden={{ id: offer.id }} title="Entwurf löschen?" text="Der Entwurf wird endgültig entfernt." confirmLabel="Löschen" danger>
                Löschen
              </ConfirmButton>
            )}
          </>
        }
      />
      <Flash ok={sp.ok} error={sp.fehler} />

      {isDraft ? (
        <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
          <Card title="Entwurf bearbeiten">
            <OfferForm
              customers={customers}
              cancelHref="/admin/angebote"
              values={{
                id: offer.id,
                customerId: offer.customerId,
                offerDate: toInputDate(offer.offerDate),
                validUntil: toInputDate(offer.validUntil),
                oilType: offer.oilType,
                estimatedQuantity: offer.estimatedQuantity,
                conditions: offer.conditions,
                pickupAgreement: offer.pickupAgreement,
                additionalTerms: offer.additionalTerms,
                notes: offer.notes,
              }}
            />
          </Card>
          <Card title="Versand an den Kunden">
            {blockers.length > 0 ? (
              <>
                <Notice tone="warn">
                  <p className="font-bold">Versand und PDF-Download sind gesperrt, bis Folgendes erledigt ist:</p>
                  <ul className="mt-1 list-disc pl-5">
                    {blockers.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                  {!readiness.ready && (
                    <p className="mt-2">
                      <Link href="/admin/einstellungen" className="font-bold underline">Zu den Einstellungen</Link>
                    </p>
                  )}
                </Notice>
                <p className="text-sm text-ink-700">Die Vorschau im Admin bleibt möglich und ist bei unvollständigen Firmendaten als „ENTWURF – Firmendaten unvollständig“ gekennzeichnet.</p>
              </>
            ) : (
              <>
                <p className="text-sm text-ink-700">
                  Das Angebot wird als PDF an <strong>{offer.customer.email}</strong> gesendet. Danach ist es nicht mehr bearbeitbar; für Änderungen duplizieren Sie es.
                </p>
                <div className="mt-4">
                  <ConfirmButton
                    action={sendOfferAction}
                    hidden={{ id: offer.id }}
                    className="btn btn-primary btn-sm"
                    title="Angebot jetzt versenden?"
                    text={`Das Angebot ${offer.offerNumber} wird per E-Mail mit PDF an ${offer.customer.email} gesendet.`}
                    confirmLabel="Jetzt senden"
                  >
                    Per E-Mail senden
                  </ConfirmButton>
                </div>
              </>
            )}
          </Card>
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
          <Card title="Inhalt">
            <DefList
              rows={[
                ['Datum', formatDate(offer.offerDate)],
                ['Gültig bis', formatDate(offer.validUntil)],
                ['Art des Öls', offer.oilType],
                ['Geschätzte Menge', offer.estimatedQuantity],
                ['Ankaufskonditionen', <span key="c" className="whitespace-pre-line">{offer.conditions}</span>],
                ['Abholvereinbarung', <span key="p" className="whitespace-pre-line">{offer.pickupAgreement}</span>],
                ['Zusätzliche Bedingungen', <span key="a" className="whitespace-pre-line">{offer.additionalTerms}</span>],
                ['Interne Notizen', <span key="n" className="whitespace-pre-line">{offer.notes}</span>],
              ]}
            />
          </Card>
          <div className="space-y-6">
            <Card title="Verlauf">
              <DefList
                rows={[
                  ['Erstellt', formatDate(offer.createdAt)],
                  ['Versendet', formatDate(offer.sentAt)],
                  ['Angenommen', formatDate(offer.acceptedAt)],
                  ['Abgelehnt', formatDate(offer.declinedAt)],
                ]}
              />
            </Card>
            <Card title="Ergebnis vermerken">
              {offer.status === 'VERSENDET' ? (
                <>
                  <p className="mb-3 text-sm text-ink-700">Hat der Kunde telefonisch oder per E-Mail geantwortet? Vermerken Sie das Ergebnis manuell.</p>
                  <div className="flex flex-wrap gap-2">
                    <ConfirmButton action={outcomeAction} hidden={{ id: offer.id, status: 'ANGENOMMEN' }} className="btn btn-primary btn-sm" title="Angebot als angenommen vermerken?" text="Der Kundenstatus wird auf „Angebot angenommen“ gesetzt." confirmLabel="Als angenommen vermerken">
                      Angenommen
                    </ConfirmButton>
                    <ConfirmButton action={outcomeAction} hidden={{ id: offer.id, status: 'ABGELEHNT' }} title="Angebot als abgelehnt vermerken?" confirmLabel="Als abgelehnt vermerken" danger>
                      Abgelehnt
                    </ConfirmButton>
                    <ConfirmButton action={outcomeAction} hidden={{ id: offer.id, status: 'ABGELAUFEN' }} title="Angebot als abgelaufen markieren?" confirmLabel="Als abgelaufen markieren">
                      Abgelaufen
                    </ConfirmButton>
                  </div>
                  {offer.displayStatus === 'ABGELAUFEN' && <p className="mt-3 text-sm text-ink-600">Die Gültigkeit ist überschritten; der Status wird bereits als „Abgelaufen“ angezeigt.</p>}
                </>
              ) : (
                <p className="text-sm text-ink-700">Dieses Angebot ist abgeschlossen ({OFFER_STATUS_LABEL[offer.status]}). Für ein neues Angebot nutzen Sie „Duplizieren“.</p>
              )}
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
