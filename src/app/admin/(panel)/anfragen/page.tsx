import Link from 'next/link';
import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/session';
import { EmptyState, Flash, PageHeader, Pagination } from '@/components/admin/ui';
import { FilterBar, SortTh, paramsOf } from '@/components/admin/crm/FilterBar';
import { InquiryStatusBadge, MailStatusBadge, SourceBadge } from '@/components/admin/crm/badges';
import { fmtDateTime } from '@/components/admin/crm/format';
import { BUSINESS_TYPE_LABEL, INQUIRY_STATUS_LABEL, MONTHLY_VOLUME_LABEL, SOURCE_LABEL, enumOptions } from '@/lib/labels';
import { inquiryParams, listInquiries } from '@/lib/services/crm';

export const metadata: Metadata = { title: 'Anfragen' };

export default async function InquiriesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireUser();
  const sp = await searchParams;
  const p = inquiryParams(sp);
  const { rows, total, pages } = await listInquiries(p);
  const params = { ...paramsOf(p), sort: p.sort, dir: p.dir };
  const str = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

  return (
    <>
      <PageHeader title="Anfragen" description={`${total} ${total === 1 ? 'Anfrage' : 'Anfragen'} über das Angebotsformular`} />
      <Flash ok={str(sp.ok)} error={str(sp.fehler)} />
      <FilterBar
        action="/admin/anfragen"
        reset="/admin/anfragen"
        fields={[
          { kind: 'text', name: 'q', label: 'Suche', placeholder: 'Betrieb, Name, E-Mail, Ort, Nummer', value: p.q },
          { kind: 'select', name: 'status', label: 'Status', value: p.status, options: enumOptions(INQUIRY_STATUS_LABEL) },
          { kind: 'select', name: 'quelle', label: 'Quelle', value: p.source, options: enumOptions(SOURCE_LABEL) },
          { kind: 'select', name: 'art', label: 'Betriebsart', value: p.type, options: enumOptions(BUSINESS_TYPE_LABEL) },
          { kind: 'date', name: 'von', label: 'Von', value: p.from },
          { kind: 'date', name: 'bis', label: 'Bis', value: p.to },
        ]}
      />
      <div className="a-card overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState
            title={total === 0 && !p.q && !p.status ? 'Noch keine Anfragen' : 'Keine Treffer'}
            text={
              total === 0 && !p.q && !p.status
                ? 'Sobald Besucher das Formular „Angebot anfordern“ absenden, erscheinen die Anfragen hier.'
                : 'Passen Sie die Filter an oder setzen Sie sie zurück.'
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="a-table">
              <thead>
                <tr>
                  <SortTh label="Nr." field="requestNumber" sort={p.sort} dir={p.dir} baseHref="/admin/anfragen" params={params} />
                  <SortTh label="Eingang" field="createdAt" sort={p.sort} dir={p.dir} baseHref="/admin/anfragen" params={params} className="hidden sm:table-cell" />
                  <SortTh label="Betrieb" field="companyName" sort={p.sort} dir={p.dir} baseHref="/admin/anfragen" params={params} />
                  <SortTh label="Ort" field="city" sort={p.sort} dir={p.dir} baseHref="/admin/anfragen" params={params} className="hidden lg:table-cell" />
                  <th scope="col" className="hidden xl:table-cell">
                    Menge/Monat
                  </th>
                  <th scope="col" className="hidden lg:table-cell">
                    Quelle
                  </th>
                  <SortTh label="Status" field="status" sort={p.sort} dir={p.dir} baseHref="/admin/anfragen" params={params} />
                  <th scope="col" className="hidden xl:table-cell">
                    E-Mails
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((i) => (
                  <tr key={i.id}>
                    <td className="whitespace-nowrap">
                      <Link href={`/admin/anfragen/${i.id}`} className="row-link num-tabular">
                        {i.requestNumber}
                      </Link>
                    </td>
                    <td className="hidden whitespace-nowrap sm:table-cell">{fmtDateTime(i.createdAt)}</td>
                    <td>
                      <span className="font-semibold">{i.companyName}</span>
                      <span className="block text-xs text-ink-600">
                        {BUSINESS_TYPE_LABEL[i.businessType]} · {i.contactPerson}
                      </span>
                    </td>
                    <td className="hidden whitespace-nowrap lg:table-cell">
                      {i.postalCode} {i.city}
                    </td>
                    <td className="hidden whitespace-nowrap xl:table-cell">{MONTHLY_VOLUME_LABEL[i.monthlyVolume]}</td>
                    <td className="hidden lg:table-cell">
                      <SourceBadge source={i.sourceCategory} />
                    </td>
                    <td>
                      <InquiryStatusBadge status={i.status} />
                    </td>
                    <td className="hidden xl:table-cell">
                      <span className="flex gap-1">
                        <span title="Benachrichtigung an Administrator">
                          <MailStatusBadge status={i.adminMailStatus} />
                        </span>
                      </span>
                      {(i.adminMailStatus === 'FAILED' || i.customerMailStatus === 'FAILED') && <span className="mt-1 block text-xs font-semibold text-danger-600">E-Mail-Versand prüfen</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={p.page} pages={pages} baseHref="/admin/anfragen" params={params} />
      </div>
    </>
  );
}
