import Link from 'next/link';
import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/session';
import { EmptyState, Flash, PageHeader, Pagination } from '@/components/admin/ui';
import { FilterBar, SortTh, paramsOf } from '@/components/admin/crm/FilterBar';
import { CustomerStatusBadge } from '@/components/admin/crm/badges';
import { fmtDate, fmtLiters } from '@/components/admin/crm/format';
import { BUSINESS_TYPE_LABEL, CUSTOMER_STATUS_LABEL, MONTHLY_VOLUME_ESTIMATE, MONTHLY_VOLUME_LABEL, SOURCE_LABEL, enumOptions } from '@/lib/labels';
import { customerParams, listCustomers } from '@/lib/services/crm';

export const metadata: Metadata = { title: 'Kunden' };

export default async function CustomersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireUser();
  const sp = await searchParams;
  const p = customerParams(sp);
  const { rows, total, pages, actual, next } = await listCustomers(p);
  const params = { ...paramsOf(p), sort: p.sort, dir: p.dir };
  const str = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const filtered = !!(p.q || p.status || p.source || p.type || p.city);
  const exportQs = new URLSearchParams(Object.entries(paramsOf(p)).filter(([, v]) => v) as [string, string][]).toString();

  return (
    <>
      <PageHeader
        title="Kunden"
        description={`${total} ${total === 1 ? 'Kunde / Interessent' : 'Kunden / Interessenten'}`}
        actions={
          <>
            <Link href="/admin/kunden/neu" className="btn btn-primary btn-sm">
              Kunde anlegen
            </Link>
            <Link href="/admin/kunden/import" className="btn btn-outline btn-sm">
              CSV-Import
            </Link>
            <a href={`/admin/kunden/export${exportQs ? `?${exportQs}` : ''}`} className="btn btn-outline btn-sm" download>
              CSV-Export{filtered ? ' (gefiltert)' : ''}
            </a>
          </>
        }
      />
      <Flash ok={str(sp.ok)} error={str(sp.fehler)} />
      <FilterBar
        action="/admin/kunden"
        reset="/admin/kunden"
        fields={[
          { kind: 'text', name: 'q', label: 'Suche', placeholder: 'Firma, Name, E-Mail, Telefon, PLZ, Nummer', value: p.q },
          { kind: 'select', name: 'status', label: 'Status', value: p.status, options: enumOptions(CUSTOMER_STATUS_LABEL) },
          { kind: 'select', name: 'art', label: 'Betriebsart', value: p.type, options: enumOptions(BUSINESS_TYPE_LABEL) },
          { kind: 'select', name: 'quelle', label: 'Quelle', value: p.source, options: enumOptions(SOURCE_LABEL) },
          { kind: 'text', name: 'ort', label: 'Ort', placeholder: 'z. B. Offenburg', value: p.city },
        ]}
      />
      <div className="a-card overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState
            title={filtered ? 'Keine Treffer' : 'Noch keine Kunden'}
            text={filtered ? 'Passen Sie die Filter an oder setzen Sie sie zurück.' : 'Kunden entstehen automatisch aus Online-Anfragen. Sie können Betriebe auch manuell anlegen oder per CSV importieren.'}
            action={
              !filtered && (
                <Link href="/admin/kunden/neu" className="btn btn-primary btn-sm">
                  Ersten Kunden anlegen
                </Link>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="a-table">
              <thead>
                <tr>
                  <SortTh label="Nr." field="customerNumber" sort={p.sort} dir={p.dir} baseHref="/admin/kunden" params={params} className="hidden sm:table-cell" />
                  <SortTh label="Firma" field="companyName" sort={p.sort} dir={p.dir} baseHref="/admin/kunden" params={params} />
                  <SortTh label="Ort" field="city" sort={p.sort} dir={p.dir} baseHref="/admin/kunden" params={params} className="hidden md:table-cell" />
                  <SortTh label="Status" field="status" sort={p.sort} dir={p.dir} baseHref="/admin/kunden" params={params} />
                  <th scope="col" className="hidden lg:table-cell">
                    Menge/Monat
                  </th>
                  <th scope="col" className="hidden xl:table-cell">
                    Abgeholt gesamt
                  </th>
                  <SortTh label="Letzter Kontakt" field="lastContactAt" sort={p.sort} dir={p.dir} baseHref="/admin/kunden" params={params} className="hidden lg:table-cell" />
                  <th scope="col" className="hidden xl:table-cell">
                    Nächste Abholung
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id}>
                    <td className="num-tabular hidden whitespace-nowrap sm:table-cell">{c.customerNumber}</td>
                    <td>
                      <Link href={`/admin/kunden/${c.id}`} className="row-link">
                        {c.companyName}
                      </Link>
                      <span className="block text-xs text-ink-600">
                        {BUSINESS_TYPE_LABEL[c.businessType]}
                        {c.contactPerson ? ` · ${c.contactPerson}` : ''}
                      </span>
                    </td>
                    <td className="hidden whitespace-nowrap md:table-cell">{[c.postalCode, c.city].filter(Boolean).join(' ') || '–'}</td>
                    <td>
                      <CustomerStatusBadge status={c.status} />
                    </td>
                    <td className="hidden whitespace-nowrap lg:table-cell" title={c.estimatedLiters === null ? `Schätzung aus Stufe „${MONTHLY_VOLUME_LABEL[c.estimatedVolume]}“` : undefined}>
                      {c.estimatedLiters !== null
                        ? fmtLiters(c.estimatedLiters)
                        : c.estimatedVolume === 'UNBEKANNT'
                          ? '–'
                          : `≈ ${fmtLiters(MONTHLY_VOLUME_ESTIMATE[c.estimatedVolume])}`}
                    </td>
                    <td className="hidden whitespace-nowrap xl:table-cell">{fmtLiters(actual.get(c.id) ?? 0)}</td>
                    <td className="hidden whitespace-nowrap lg:table-cell">{fmtDate(c.lastContactAt)}</td>
                    <td className="hidden whitespace-nowrap xl:table-cell">{fmtDate(next.get(c.id))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={p.page} pages={pages} baseHref="/admin/kunden" params={params} />
      </div>
    </>
  );
}
