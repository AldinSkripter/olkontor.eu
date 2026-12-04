import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/session';
import { AdminForm, AInput, ASelect, ATextarea, SubmitButton } from '@/components/admin/AdminForm';
import { Badge, Card, DefList, EmptyState, Flash, Notice, PageHeader } from '@/components/admin/ui';
import { ConfirmButton } from '@/components/admin/ConfirmButton';
import { EmailComposer } from '@/components/admin/crm/EmailComposer';
import { CustomerStatusBadge, InquiryStatusBadge, SourceBadge } from '@/components/admin/crm/badges';
import { fmtDate, fmtDateTime, fmtLiters, toInputDateTime } from '@/components/admin/crm/format';
import {
  BUSINESS_TYPE_LABEL,
  COMMUNICATION_TYPE_LABEL,
  CONTAINER_LABEL,
  MONTHLY_VOLUME_ESTIMATE,
  MONTHLY_VOLUME_LABEL,
  OFFER_STATUS_LABEL,
  PICKUP_PREFERENCE_LABEL,
  PICKUP_STATUS_LABEL,
  enumOptions,
} from '@/lib/labels';
import { canEmailCustomer, composerTemplates, getCustomerDetail } from '@/lib/services/crm';
import { CustomerForm } from '../CustomerForm';
import { addCommunicationAction, addNoteAction, deleteNoteAction, eraseCustomerAction, updateCustomerAction } from '../actions';

export const metadata: Metadata = { title: 'Kundenprofil' };

const SECTIONS = [
  ['uebersicht', 'Übersicht'],
  ['kommunikation', 'Kommunikation'],
  ['anfragen', 'Anfragen'],
  ['abholungen', 'Abholungen'],
  ['angebote', 'Angebote'],
  ['email', 'E-Mail'],
  ['stammdaten', 'Stammdaten bearbeiten'],
  ['datenschutz', 'Datenschutz'],
];

export default async function CustomerDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const detail = await getCustomerDetail(id);
  if (!detail) notFound();
  const { customer: c, actualLiters, nextPickupAt } = detail;
  const anonymized = !!c.anonymizedAt;
  const mailCheck = canEmailCustomer({ ...c, _count: { inquiries: c.inquiries.length, offers: c.offers.length, pickups: c.pickups.length, messages: c.messages.length } });
  const templates = mailCheck.ok
    ? await composerTemplates({
        name: c.contactPerson || c.companyName,
        betrieb: c.companyName,
        adresse: [c.street, [c.postalCode, c.city].filter(Boolean).join(' ')].filter(Boolean).join(', ') || undefined,
        anfragenummer: c.inquiries[0]?.requestNumber,
        menge: c.estimatedLiters !== null ? fmtLiters(c.estimatedLiters) : MONTHLY_VOLUME_LABEL[c.estimatedVolume],
        termin: nextPickupAt ? fmtDateTime(nextPickupAt) : undefined,
      })
    : [];
  const estimate =
    c.estimatedLiters !== null ? fmtLiters(c.estimatedLiters) : c.estimatedVolume === 'UNBEKANNT' ? null : `≈ ${fmtLiters(MONTHLY_VOLUME_ESTIMATE[c.estimatedVolume])} (Stufe „${MONTHLY_VOLUME_LABEL[c.estimatedVolume]}“)`;
  const nowLocal = toInputDateTime(new Date());

  return (
    <>
      <PageHeader
        back={{ href: '/admin/kunden', label: 'Alle Kunden' }}
        title={c.companyName}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <span className="num-tabular font-semibold">{c.customerNumber}</span>
            <CustomerStatusBadge status={c.status} />
            <Badge>{BUSINESS_TYPE_LABEL[c.businessType]}</Badge>
          </span>
        }
        actions={
          !anonymized && (
            <>
              <Link href={`/admin/angebote/neu?kunde=${c.id}`} className="btn btn-primary btn-sm">
                Angebot erstellen
              </Link>
              <Link href={`/admin/abholungen/neu?kunde=${c.id}`} className="btn btn-outline btn-sm">
                Abholung planen
              </Link>
            </>
          )
        }
      />
      <Flash ok={sp.ok} error={sp.fehler} />
      {anonymized && <Notice tone="warn">Dieses Profil wurde am {fmtDate(c.anonymizedAt)} anonymisiert. Personenbezogene Daten sind entfernt; Abholungen und Angebote bleiben aus Aufbewahrungsgründen erhalten.</Notice>}

      <nav aria-label="Bereiche des Kundenprofils" className="mb-6 flex gap-1 overflow-x-auto border-b border-ink-200 pb-px">
        {SECTIONS.map(([anchor, label]) => (
          <a key={anchor} href={`#${anchor}`} className="whitespace-nowrap border-b-2 border-transparent px-3 py-2 text-sm font-semibold text-ink-700 hover:border-gold-500 hover:text-ink-950">
            {label}
          </a>
        ))}
      </nav>

      <div className="space-y-6">
        <Card title="Übersicht" className="scroll-mt-24">
          <div id="uebersicht" className="scroll-mt-24" />
          <DefList
            rows={[
              ['Firmenname', <strong key="f">{c.companyName}</strong>],
              ['Betriebsart', BUSINESS_TYPE_LABEL[c.businessType]],
              ['Ansprechpartner', c.contactPerson],
              ['Telefon', c.phone ? <a key="p" href={`tel:${c.phone.replace(/[^+\d]/g, '')}`} className="font-semibold underline decoration-gold-500 underline-offset-2">{c.phone}</a> : null],
              ['E-Mail', c.email ? <a key="e" href={`mailto:${c.email}`} className="break-all font-semibold underline decoration-gold-500 underline-offset-2">{c.email}</a> : null],
              ['Adresse', [c.street, [c.postalCode, c.city].filter(Boolean).join(' ')].filter(Boolean).join(', ')],
              ['Geschätzte Monatsmenge', estimate],
              ['Tatsächlich abgeholt (gesamt)', fmtLiters(actualLiters)],
              ['Sammelbehälter', `${CONTAINER_LABEL[c.hasContainer]}${c.containerCount !== null ? ` · Anzahl: ${c.containerCount}` : ''}`],
              ['Abholfrequenz', PICKUP_PREFERENCE_LABEL[c.pickupFrequency]],
              ['Vereinbarte Konditionen', c.agreedTerms ? <span key="t" className="whitespace-pre-wrap">{c.agreedTerms}</span> : null],
              ['Interne Notizen', c.internalNotes ? <span key="n" className="whitespace-pre-wrap">{c.internalNotes}</span> : null],
              ['Quelle', <SourceBadge key="s" source={c.sourceCategory} />],
              ['Erlaubte Kanäle', c.allowedChannels.length ? c.allowedChannels.map((x) => COMMUNICATION_TYPE_LABEL[x]).join(', ') : null],
              ['Hinweis zur Kontaktaufnahme', c.channelNote],
              ['Erstellt am', fmtDate(c.createdAt)],
              ['Letzter Kontakt', fmtDate(c.lastContactAt)],
              ['Nächster Kontakt', fmtDate(c.nextContactAt)],
              ['Nächste Abholung', nextPickupAt ? fmtDateTime(nextPickupAt) : null],
            ]}
          />
        </Card>

        <div id="kommunikation" className="grid scroll-mt-24 gap-6 lg:grid-cols-2">
          <Card title="Kontakt eintragen">
            {anonymized ? (
              <p className="text-sm text-ink-600">Bei anonymisierten Profilen nicht möglich.</p>
            ) : (
              <AdminForm action={addCommunicationAction} resetOnSuccess className="space-y-3">
                <input type="hidden" name="customerId" value={c.id} />
                <div className="grid gap-3 sm:grid-cols-2">
                  <ASelect name="type" label="Art des Kontakts" defaultValue="TELEFON" options={enumOptions(COMMUNICATION_TYPE_LABEL)} />
                  <ASelect
                    name="direction"
                    label="Richtung"
                    defaultValue="AUSGEHEND"
                    options={[
                      { value: 'AUSGEHEND', label: 'Von uns ausgehend' },
                      { value: 'EINGEHEND', label: 'Vom Kunden eingehend' },
                    ]}
                  />
                </div>
                <AInput name="occurredAt" label="Datum und Uhrzeit" type="datetime-local" defaultValue={nowLocal} required />
                <AInput name="subject" label="Betreff / Anlass" maxLength={200} />
                <ATextarea name="body" label="Gesprächsnotiz" rows={3} />
                <AInput name="nextContactAt" label="Nächster Kontakt (optional)" type="date" />
                <SubmitButton>Kontakt speichern</SubmitButton>
              </AdminForm>
            )}
          </Card>

          <Card title="Interne Kommentare">
            {!anonymized && (
              <AdminForm action={addNoteAction} resetOnSuccess className="mb-4 space-y-3">
                <input type="hidden" name="customerId" value={c.id} />
                <ATextarea name="body" label="Neuer Kommentar (nur intern)" rows={3} />
                <SubmitButton>Kommentar speichern</SubmitButton>
              </AdminForm>
            )}
            {c.notes.length === 0 ? (
              <p className="text-sm text-ink-600">Noch keine Kommentare.</p>
            ) : (
              <ul className="divide-y divide-ink-100 border-t border-ink-100">
                {c.notes.map((n) => (
                  <li key={n.id} className="flex items-start justify-between gap-3 py-3 text-sm">
                    <div className="min-w-0">
                      <p className="whitespace-pre-wrap break-words">{n.body}</p>
                      <p className="mt-1 text-xs text-ink-600">
                        {n.authorName ?? 'Unbekannt'} · {fmtDateTime(n.createdAt)}
                      </p>
                    </div>
                    {(n.authorId === user.id || user.role === 'ADMIN') && (
                      <ConfirmButton action={deleteNoteAction} hidden={{ id: n.id }} title="Kommentar löschen?" confirmLabel="Löschen" danger className="shrink-0 text-xs font-semibold text-danger-600 underline">
                        Löschen
                      </ConfirmButton>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <Card title="Kommunikationshistorie">
          {c.communications.length === 0 ? (
            <EmptyState title="Noch keine Kontakte erfasst" text="Telefonate, E-Mails und persönliche Gespräche erscheinen hier chronologisch." />
          ) : (
            <ol className="relative space-y-4 border-l-2 border-gold-300 pl-5">
              {c.communications.map((m) => (
                <li key={m.id} className="relative">
                  <span aria-hidden="true" className="absolute -left-[1.6rem] top-1.5 h-2.5 w-2.5 rounded-full bg-gold-500" />
                  <p className="flex flex-wrap items-center gap-2 text-sm">
                    <Badge tone={m.type === 'EMAIL' ? 'blue' : 'neutral'}>{COMMUNICATION_TYPE_LABEL[m.type]}</Badge>
                    <Badge>{m.direction === 'EINGEHEND' ? 'eingehend' : 'ausgehend'}</Badge>
                    <span className="text-xs text-ink-600">
                      {fmtDateTime(m.occurredAt)}
                      {m.authorName ? ` · ${m.authorName}` : ''}
                    </span>
                  </p>
                  {m.subject && <p className="mt-1 font-semibold">{m.subject}</p>}
                  {m.body && <p className="mt-0.5 line-clamp-4 whitespace-pre-wrap text-sm text-ink-700">{m.body}</p>}
                </li>
              ))}
            </ol>
          )}
        </Card>

        <div id="anfragen" className="scroll-mt-24">
          <Card title="Anfragenhistorie" pad={false}>
            {c.inquiries.length === 0 ? (
              <EmptyState title="Keine Anfragen" text="Zu diesem Kunden liegt keine Online-Anfrage vor." />
            ) : (
              <div className="overflow-x-auto">
                <table className="a-table">
                  <thead>
                    <tr>
                      <th>Nr.</th>
                      <th>Eingang</th>
                      <th>Menge/Monat</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {c.inquiries.map((i) => (
                      <tr key={i.id}>
                        <td>
                          <Link href={`/admin/anfragen/${i.id}`} className="row-link num-tabular">
                            {i.requestNumber}
                          </Link>
                        </td>
                        <td className="whitespace-nowrap">{fmtDateTime(i.createdAt)}</td>
                        <td>{MONTHLY_VOLUME_LABEL[i.monthlyVolume]}</td>
                        <td>
                          <InquiryStatusBadge status={i.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        <div id="abholungen" className="scroll-mt-24">
          <Card
            title="Abholungshistorie"
            pad={false}
            actions={
              !anonymized && (
                <Link href={`/admin/abholungen/neu?kunde=${c.id}`} className="text-sm font-semibold underline decoration-gold-500 decoration-2 underline-offset-4">
                  Abholung planen
                </Link>
              )
            }
          >
            {c.pickups.length === 0 ? (
              <EmptyState title="Keine Abholungen" text="Geplante und abgeschlossene Abholungen dieses Kunden erscheinen hier." />
            ) : (
              <div className="overflow-x-auto">
                <table className="a-table">
                  <thead>
                    <tr>
                      <th>Nr.</th>
                      <th>Termin</th>
                      <th>Geschätzt</th>
                      <th>Tatsächlich</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {c.pickups.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <Link href={`/admin/abholungen/${p.id}`} className="row-link num-tabular">
                            {p.pickupNumber}
                          </Link>
                        </td>
                        <td className="whitespace-nowrap">{fmtDateTime(p.scheduledAt)}</td>
                        <td>{fmtLiters(p.estimatedLiters)}</td>
                        <td>{fmtLiters(p.actualLiters)}</td>
                        <td>
                          <Badge tone={p.status === 'ABGESCHLOSSEN' ? 'dark' : p.status === 'STORNIERT' ? 'red' : 'neutral'}>{PICKUP_STATUS_LABEL[p.status]}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        <div id="angebote" className="scroll-mt-24">
          <Card
            title="Angebote"
            pad={false}
            actions={
              !anonymized && (
                <Link href={`/admin/angebote/neu?kunde=${c.id}`} className="text-sm font-semibold underline decoration-gold-500 decoration-2 underline-offset-4">
                  Angebot erstellen
                </Link>
              )
            }
          >
            {c.offers.length === 0 ? (
              <EmptyState title="Keine Angebote" text="Angebote für diesen Kunden erscheinen hier." />
            ) : (
              <div className="overflow-x-auto">
                <table className="a-table">
                  <thead>
                    <tr>
                      <th>Nr.</th>
                      <th>Datum</th>
                      <th>Gültig bis</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {c.offers.map((o) => (
                      <tr key={o.id}>
                        <td>
                          <Link href={`/admin/angebote/${o.id}`} className="row-link num-tabular">
                            {o.offerNumber}
                          </Link>
                        </td>
                        <td>{fmtDate(o.offerDate)}</td>
                        <td>{fmtDate(o.validUntil)}</td>
                        <td>
                          <Badge tone={o.status === 'ANGENOMMEN' ? 'dark' : o.status === 'ENTWURF' ? 'neutral' : 'blue'}>{OFFER_STATUS_LABEL[o.status]}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        <div id="email" className="scroll-mt-24">
          <Card title="E-Mail senden">
            {anonymized ? (
              <p className="text-sm text-ink-600">Bei anonymisierten Profilen nicht möglich.</p>
            ) : !mailCheck.ok ? (
              <Notice tone="warn">{mailCheck.reason}</Notice>
            ) : templates.length === 0 ? (
              <p className="text-sm text-ink-600">Alle manuellen E-Mail-Vorlagen sind deaktiviert (Admin → E-Mail).</p>
            ) : (
              <>
                <p className="mb-4 text-sm text-ink-600">Einzelne Nachricht an diesen Kontakt – Text vor dem Senden prüfen und anpassen. Es gibt keinen Serien- oder Massenversand.</p>
                <EmailComposer target="customer" id={c.id} to={c.email!} templates={templates} />
              </>
            )}
          </Card>
        </div>

        {!anonymized && (
          <div id="stammdaten" className="scroll-mt-24">
            <Card title="Stammdaten bearbeiten">
              <CustomerForm action={updateCustomerAction} customer={c} submitLabel="Änderungen speichern" />
            </Card>
          </div>
        )}

        <div id="datenschutz" className="scroll-mt-24">
          <Card title="Datenschutz (DSGVO)">
            <p className="mb-4 max-w-3xl text-sm text-ink-700">
              Auskunft und Löschung personenbezogener Daten. Der Export enthält Stammdaten, Notizen, Kommunikation, Anfragen, Nachrichten, Abholungen, Angebote und das E-Mail-Protokoll zu diesem Kunden.
            </p>
            <div className="flex flex-wrap gap-3">
              <a href={`/admin/kunden/${c.id}/export`} className="btn btn-outline btn-sm" download>
                Daten als JSON exportieren
              </a>
              {user.role === 'ADMIN' && !anonymized && (
                <ConfirmButton
                  action={eraseCustomerAction}
                  hidden={{ id: c.id }}
                  title="Personenbezogene Daten löschen?"
                  text={
                    c.pickups.length > 0 || c.offers.length > 0
                      ? 'Dieser Kunde hat Abholungen oder Angebote. Aus Aufbewahrungsgründen wird er anonymisiert: Name, Kontaktdaten, Notizen, Kommunikation, Anfragen und Nachrichten werden entfernt, Abholungen und Angebote bleiben ohne Personenbezug erhalten. Das kann nicht rückgängig gemacht werden.'
                      : 'Der Kunde und alle zugehörigen Daten (Notizen, Kommunikation, Anfragen, Nachrichten, E-Mail-Protokoll) werden endgültig gelöscht. Das kann nicht rückgängig gemacht werden.'
                  }
                  confirmLabel={c.pickups.length > 0 || c.offers.length > 0 ? 'Anonymisieren' : 'Endgültig löschen'}
                  className="btn btn-outline btn-sm !border-danger-600 !text-danger-600"
                  danger
                >
                  {c.pickups.length > 0 || c.offers.length > 0 ? 'Kunde anonymisieren' : 'Kunde löschen'}
                </ConfirmButton>
              )}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
