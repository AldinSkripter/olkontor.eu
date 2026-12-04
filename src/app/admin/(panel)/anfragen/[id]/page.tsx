import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/session';
import { AdminForm, ASelect, ATextarea, SubmitButton } from '@/components/admin/AdminForm';
import { Badge, Card, DefList, Flash, Notice, PageHeader } from '@/components/admin/ui';
import { ConfirmButton } from '@/components/admin/ConfirmButton';
import { EmailComposer } from '@/components/admin/crm/EmailComposer';
import { CustomerStatusBadge, InquiryStatusBadge, MailStatusBadge, SourceBadge } from '@/components/admin/crm/badges';
import { fmtDate, fmtDateTime } from '@/components/admin/crm/format';
import {
  BUSINESS_TYPE_LABEL,
  CONTAINER_LABEL,
  EMAIL_STATUS_LABEL,
  INQUIRY_STATUS_LABEL,
  MONTHLY_VOLUME_LABEL,
  PICKUP_PREFERENCE_LABEL,
  enumOptions,
} from '@/lib/labels';
import { composerTemplates, emailLogsFor, getInquiry } from '@/lib/services/crm';
import { deleteInquiryAndGo, saveInquiryNote, setInquiryStatus } from '../actions';

export const metadata: Metadata = { title: 'Anfrage' };

export default async function InquiryDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const i = await getInquiry(id);
  if (!i) notFound();
  const [logs, templates] = await Promise.all([
    emailLogsFor('inquiry', i.id),
    composerTemplates({
      name: i.contactPerson,
      betrieb: i.companyName,
      anfragenummer: i.requestNumber,
      adresse: `${i.street}, ${i.postalCode} ${i.city}`,
      menge: MONTHLY_VOLUME_LABEL[i.monthlyVolume],
    }),
  ]);
  const quick = i.customerId ? `kunde=${i.customerId}` : '';

  return (
    <>
      <PageHeader
        back={{ href: '/admin/anfragen', label: 'Alle Anfragen' }}
        title={`Anfrage ${i.requestNumber}`}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <InquiryStatusBadge status={i.status} /> Eingegangen am {fmtDateTime(i.createdAt)}
          </span>
        }
        actions={
          <>
            {i.customerId && (
              <>
                <Link href={`/admin/angebote/neu?${quick}&anfrage=${i.id}`} className="btn btn-primary btn-sm">
                  Angebot erstellen
                </Link>
                <Link href={`/admin/abholungen/neu?${quick}`} className="btn btn-outline btn-sm">
                  Abholung planen
                </Link>
              </>
            )}
          </>
        }
      />
      <Flash ok={sp.ok} error={sp.fehler} />
      {(i.adminMailStatus === 'FAILED' || i.customerMailStatus === 'FAILED') && (
        <Notice tone="warn">
          Mindestens eine E-Mail zu dieser Anfrage konnte nicht versendet werden. Die Anfrage selbst ist gespeichert. Prüfen Sie die SMTP-Einstellungen und senden Sie die E-Mail im{' '}
          <Link href="/admin/email/protokoll" className="font-bold underline">
            E-Mail-Protokoll
          </Link>{' '}
          erneut.
        </Notice>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <Card title="Angaben aus dem Formular">
            <DefList
              rows={[
                ['Betrieb', <strong key="b">{i.companyName}</strong>],
                ['Art des Betriebs', BUSINESS_TYPE_LABEL[i.businessType]],
                ['Ansprechpartner', i.contactPerson],
                ['Telefon', <a key="t" href={`tel:${i.phone.replace(/[^+\d]/g, '')}`} className="font-semibold underline decoration-gold-500 underline-offset-2">{i.phone}</a>],
                ['E-Mail', <a key="e" href={`mailto:${i.email}`} className="break-all font-semibold underline decoration-gold-500 underline-offset-2">{i.email}</a>],
                ['Adresse', `${i.street}, ${i.postalCode} ${i.city}`],
                ['Art des Speiseöls', i.oilType],
                ['Geschätzte Monatsmenge', MONTHLY_VOLUME_LABEL[i.monthlyVolume]],
                ['Sammelbehälter vorhanden', CONTAINER_LABEL[i.hasContainer]],
                ['Gewünschte Abholung', PICKUP_PREFERENCE_LABEL[i.pickupPreference]],
                ['Nachricht', i.message ? <span key="m" className="whitespace-pre-wrap">{i.message}</span> : null],
                ['Datenschutz bestätigt', fmtDateTime(i.privacyAcceptedAt)],
              ]}
            />
          </Card>

          <Card title="Herkunft der Anfrage">
            <DefList
              rows={[
                ['Quelle', <SourceBadge key="s" source={i.sourceCategory} />],
                ['Referrer', i.referrerHost],
                ['Landingpage', i.landingPath],
                ['UTM Source', i.utmSource],
                ['UTM Medium', i.utmMedium],
                ['UTM Campaign', i.utmCampaign],
                ['UTM Term', i.utmTerm],
                ['UTM Content', i.utmContent],
              ]}
            />
            <p className="mt-4 text-xs text-ink-600">Die Herkunft wird aus URL-Parametern und dem Referrer zum Zeitpunkt des Absendens abgeleitet. Es werden keine Kennungen im Browser gespeichert.</p>
          </Card>

          <Card title="Antwort per E-Mail">
            {templates.length === 0 ? (
              <p className="text-sm text-ink-600">Alle manuellen E-Mail-Vorlagen sind deaktiviert (Admin → E-Mail).</p>
            ) : (
              <EmailComposer target="inquiry" id={i.id} to={i.email} templates={templates} />
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Status">
            <AdminForm action={setInquiryStatus} className="space-y-3">
              <input type="hidden" name="id" value={i.id} />
              <ASelect key={i.status} name="status" label="Bearbeitungsstatus" defaultValue={i.status} options={enumOptions(INQUIRY_STATUS_LABEL)} />
              <SubmitButton>Status speichern</SubmitButton>
            </AdminForm>
            {i.status === 'NEU' && (
              <AdminForm action={setInquiryStatus} className="mt-3 border-t border-ink-100 pt-3" quiet>
                <input type="hidden" name="id" value={i.id} />
                <input type="hidden" name="status" value="IN_BEARBEITUNG" />
                <SubmitButton className="btn btn-outline btn-sm w-full">Als „In Bearbeitung“ markieren</SubmitButton>
              </AdminForm>
            )}
          </Card>

          <Card title="Kunde">
            {i.customer ? (
              <div className="space-y-2 text-sm">
                <p>
                  Diese Anfrage ist dem Kundenprofil{' '}
                  <Link href={`/admin/kunden/${i.customer.id}`} className="row-link font-bold underline decoration-gold-500 underline-offset-2">
                    {i.customer.customerNumber} · {i.customer.companyName}
                  </Link>{' '}
                  zugeordnet.
                </p>
                <CustomerStatusBadge status={i.customer.status} />
              </div>
            ) : (
              <p className="text-sm text-ink-600">Dieser Anfrage ist kein Kundenprofil zugeordnet (Profil wurde gelöscht).</p>
            )}
            {i.offers.length > 0 && (
              <div className="mt-4 border-t border-ink-100 pt-3 text-sm">
                <p className="mb-1 font-bold">Angebote zu dieser Anfrage</p>
                <ul className="space-y-1">
                  {i.offers.map((o) => (
                    <li key={o.id}>
                      <Link href={`/admin/angebote/${o.id}`} className="underline decoration-gold-500 underline-offset-2">
                        {o.offerNumber}
                      </Link>{' '}
                      <Badge>{o.status}</Badge>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>

          <Card title="Interne Notiz">
            <AdminForm action={saveInquiryNote} className="space-y-3">
              <input type="hidden" name="id" value={i.id} />
              <ATextarea name="internalNote" label="Notiz (nur intern sichtbar)" defaultValue={i.internalNote} rows={4} />
              <SubmitButton>Notiz speichern</SubmitButton>
            </AdminForm>
          </Card>

          <Card title="E-Mail-Versand zu dieser Anfrage">
            <ul className="mb-3 space-y-1 text-sm">
              <li className="flex items-center justify-between gap-2">
                Benachrichtigung an Administrator <MailStatusBadge status={i.adminMailStatus} />
              </li>
              <li className="flex items-center justify-between gap-2">
                Bestätigung an Kunden <MailStatusBadge status={i.customerMailStatus} />
              </li>
            </ul>
            {logs.length > 0 && (
              <ul className="divide-y divide-ink-100 border-t border-ink-100 text-xs">
                {logs.map((l) => (
                  <li key={l.id} className="py-2">
                    <span className="font-semibold">{l.subject}</span>
                    <span className="block text-ink-600">
                      an {l.toAddress} · {fmtDateTime(l.createdAt)} · {EMAIL_STATUS_LABEL[l.status]}
                    </span>
                    {l.error && <span className="block text-danger-600">{l.error}</span>}
                  </li>
                ))}
              </ul>
            )}
            <Link href="/admin/email/protokoll" className="mt-3 inline-block text-sm font-semibold underline decoration-gold-500 decoration-2 underline-offset-4">
              Zum E-Mail-Protokoll
            </Link>
          </Card>

          {user.role === 'ADMIN' && (
            <Card title="Löschen">
              <p className="mb-3 text-sm text-ink-600">Löscht die Anfrage endgültig (z. B. Spam). Das Kundenprofil bleibt bestehen. Nur für Administratoren.</p>
              <ConfirmButton
                action={deleteInquiryAndGo}
                hidden={{ id: i.id }}
                title="Anfrage endgültig löschen?"
                text={`Die Anfrage ${i.requestNumber} und das zugehörige E-Mail-Protokoll werden unwiderruflich gelöscht.`}
                confirmLabel="Endgültig löschen"
                className="btn btn-outline btn-sm !border-danger-600 !text-danger-600"
                danger
              >
                Anfrage löschen
              </ConfirmButton>
            </Card>
          )}
          <p className="text-xs text-ink-600">Zuletzt geändert: {fmtDate(i.updatedAt)}</p>
        </div>
      </div>
    </>
  );
}
