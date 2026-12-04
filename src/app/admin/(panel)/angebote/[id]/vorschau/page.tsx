import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Notice, PageHeader } from '@/components/admin/ui';
import { requireUser } from '@/lib/auth/session';
import { loadOfferDoc } from '@/lib/services/offers';
import { taxNotes } from '@/lib/services/offers-logic';
import { formatDate } from '@/lib/services/pickups-logic';

export const metadata = { title: 'Angebotsvorschau' };

function Block({ title, text }: { title: string; text?: string | null }) {
  if (!text?.trim()) return null;
  return (
    <section className="mt-6">
      <h3 className="flex items-center gap-2 text-[0.95rem] font-bold">
        <span aria-hidden="true" className="h-2 w-2 bg-gold-500" /> {title}
      </h3>
      <div className="mt-2 whitespace-pre-line text-[0.92rem] leading-relaxed">{text}</div>
    </section>
  );
}

/** HTML-Vorschau, die dem PDF entspricht (inhaltlich) – bei unvollständigen Firmendaten mit Wasserzeichen-Hinweis. */
export default async function OfferPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;
  const doc = await loadOfferDoc(id);
  if (!doc) notFound();
  const { offer, customer, company, readiness } = doc;
  const pdf = `/api/admin/angebote/${id}/pdf`;
  const notes = taxNotes({ smallBusiness: company.smallBusiness, vatId: '', taxNumber: '' });

  return (
    <>
      <PageHeader
        title={`Vorschau ${offer.offerNumber}`}
        back={{ href: `/admin/angebote/${id}`, label: 'Zum Angebot' }}
        actions={
          <>
            <a href={`${pdf}?vorschau=1`} target="_blank" rel="noopener" className="btn btn-outline btn-sm">PDF ansehen</a>
            {readiness.ready && <a href={`${pdf}?download=1`} className="btn btn-primary btn-sm">PDF herunterladen</a>}
          </>
        }
      />
      {!readiness.ready && (
        <Notice tone="warn">
          <p className="font-bold">ENTWURF – Firmendaten unvollständig</p>
          <p>Diese Vorschau ist nicht für den Versand geeignet. Es fehlen:</p>
          <ul className="mt-1 list-disc pl-5">
            {readiness.missing.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
          <p className="mt-2"><Link href="/admin/einstellungen" className="font-bold underline">Zu den Einstellungen</Link></p>
        </Notice>
      )}
      <article className="relative mx-auto max-w-[820px] overflow-hidden border border-ink-200 bg-white shadow-card" aria-label="Angebotsvorschau">
        {!readiness.ready && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
            <span className="-rotate-[28deg] whitespace-nowrap font-display text-2xl font-extrabold uppercase tracking-wider text-ink-300/60 sm:text-4xl">Entwurf – Firmendaten unvollständig</span>
          </div>
        )}
        <header className="on-dark border-b-[3px] border-gold-500 bg-ink-800 px-8 py-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-horizontal-dark.svg" alt={company.name} className="h-10 w-auto" />
        </header>
        <div className="px-8 py-8 sm:px-12">
          <div className="grid gap-6 sm:grid-cols-[1.3fr_1fr]">
            <div>
              <p className="border-b border-ink-300 pb-0.5 text-[0.65rem] text-ink-600">{[company.name, company.street, [company.postalCode, company.city].filter(Boolean).join(' ')].filter(Boolean).join(' · ')}</p>
              <address className="mt-3 text-sm not-italic leading-relaxed">
                <strong>{customer.companyName}</strong>
                <br />
                {customer.contactPerson && <>{customer.contactPerson}<br /></>}
                {customer.street && <>{customer.street}<br /></>}
                {[customer.postalCode, customer.city].filter(Boolean).join(' ')}
              </address>
            </div>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 self-start text-sm">
              <dt className="text-ink-600">Angebotsnummer</dt><dd className="num-tabular font-bold">{offer.offerNumber}</dd>
              <dt className="text-ink-600">Datum</dt><dd className="font-bold">{formatDate(offer.offerDate)}</dd>
              {offer.validUntil && (<><dt className="text-ink-600">Gültig bis</dt><dd className="font-bold">{formatDate(offer.validUntil)}</dd></>)}
              <dt className="text-ink-600">Kundennummer</dt><dd className="num-tabular font-bold">{customer.customerNumber}</dd>
            </dl>
          </div>

          <h2 className="mt-10 text-2xl">Angebot {offer.offerNumber}</h2>
          <span className="mt-1 block h-[3px] w-11 bg-gold-500" />
          <p className="mt-5 text-[0.92rem]">{customer.contactPerson ? `Guten Tag ${customer.contactPerson},` : 'Guten Tag,'}</p>
          <p className="mt-2 text-[0.92rem] leading-relaxed">
            vielen Dank für Ihr Interesse an {company.name}. Gern unterbreiten wir Ihnen das folgende Angebot zum Ankauf und zur Abholung {offer.oilType ? `von ${offer.oilType}` : 'von gebrauchten Speiseölen und pflanzlichen Fetten'} aus Ihrem Betrieb.
          </p>

          {(offer.oilType || offer.estimatedQuantity) && (
            <dl className="mt-5 grid grid-cols-[9rem_1fr] gap-y-2 border border-ink-200 bg-ivory-100 p-4 text-sm">
              {offer.oilType && (<><dt className="text-ink-600">Art des Öls</dt><dd className="font-bold">{offer.oilType}</dd></>)}
              {offer.estimatedQuantity && (<><dt className="text-ink-600">Geschätzte Menge</dt><dd className="font-bold">{offer.estimatedQuantity}</dd></>)}
            </dl>
          )}
          <Block title="Ankaufskonditionen" text={offer.conditions} />
          <Block title="Abholvereinbarung" text={offer.pickupAgreement} />
          <Block title="Zusätzliche Bedingungen" text={offer.additionalTerms} />
          {notes.length > 0 && <p className="mt-6 text-xs text-ink-600">{notes.join(' ')}</p>}
          <p className="mt-8 text-[0.92rem]">Bei Fragen oder für Anpassungen erreichen Sie uns jederzeit unter {company.phone}.</p>
          <p className="mt-4 text-[0.92rem]">Mit freundlichen Grüßen</p>
          <p className="mt-6 text-[0.92rem] font-bold">{company.ownerName || company.name}</p>
          {company.ownerName && <p className="text-sm text-ink-600">{company.name}</p>}
          {company.documentNote && (
            <p className="mt-6 text-[0.92rem]">
              <strong className="underline">Hinweis:</strong>
              <br />
              <strong>{company.documentNote}</strong>
            </p>
          )}
        </div>
        <footer className="grid gap-3 border-t border-ink-200 bg-ivory-100 px-8 py-4 text-[0.72rem] leading-relaxed text-ink-600 sm:grid-cols-3 sm:px-12">
          <p><strong className="text-ink-950">{company.name}</strong><br />{company.street}<br />{[company.postalCode, company.city].filter(Boolean).join(' ')}</p>
          <p>Telefon: {company.phone}{company.email && <><br />E-Mail: {company.email}</>}</p>
          <p>
            {company.ownerName && <>Inhaber/in: {company.ownerName}<br /></>}
            {company.vatId && <>USt-IdNr.: {company.vatId}<br /></>}
            {company.taxNumber && <>Steuernummer: {company.taxNumber}<br /></>}
            {company.smallBusiness && <>Kleinunternehmer gem. § 19 UStG<br /></>}
            {company.registerNumber && <>{company.registerCourt} {company.registerNumber}</>}
          </p>
        </footer>
      </article>
    </>
  );
}
