import Link from 'next/link';
import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/session';
import { EmptyState, Flash, PageHeader, Pagination } from '@/components/admin/ui';
import { FilterBar, SortTh, paramsOf } from '@/components/admin/crm/FilterBar';
import { MailStatusBadge, MessageStatusBadge } from '@/components/admin/crm/badges';
import { fmtDateTime } from '@/components/admin/crm/format';
import { MESSAGE_STATUS_LABEL, enumOptions } from '@/lib/labels';
import { listMessages, messageParams } from '@/lib/services/crm';

export const metadata: Metadata = { title: 'Nachrichten' };

export default async function MessagesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireUser();
  const sp = await searchParams;
  const p = messageParams(sp);
  const { rows, total, pages } = await listMessages(p);
  const params = { ...paramsOf(p), sort: p.sort, dir: p.dir };
  const str = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const filtered = !!(p.q || p.status || p.from || p.to);

  return (
    <>
      <PageHeader title="Nachrichten" description={`${total} ${total === 1 ? 'Nachricht' : 'Nachrichten'} über das Kontaktformular`} />
      <Flash ok={str(sp.ok)} error={str(sp.fehler)} />
      <FilterBar
        action="/admin/nachrichten"
        reset="/admin/nachrichten"
        fields={[
          { kind: 'text', name: 'q', label: 'Suche', placeholder: 'Name, E-Mail, Betreff, Text', value: p.q },
          { kind: 'select', name: 'status', label: 'Status', value: p.status, options: enumOptions(MESSAGE_STATUS_LABEL) },
          { kind: 'date', name: 'von', label: 'Von', value: p.from },
          { kind: 'date', name: 'bis', label: 'Bis', value: p.to },
        ]}
      />
      <div className="a-card overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState
            title={filtered ? 'Keine Treffer' : 'Noch keine Nachrichten'}
            text={filtered ? 'Passen Sie die Filter an oder setzen Sie sie zurück.' : 'Nachrichten aus dem Kontaktformular erscheinen hier.'}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="a-table">
              <thead>
                <tr>
                  <SortTh label="Nr." field="messageNumber" sort={p.sort} dir={p.dir} baseHref="/admin/nachrichten" params={params} />
                  <SortTh label="Eingang" field="createdAt" sort={p.sort} dir={p.dir} baseHref="/admin/nachrichten" params={params} className="hidden sm:table-cell" />
                  <SortTh label="Absender" field="name" sort={p.sort} dir={p.dir} baseHref="/admin/nachrichten" params={params} />
                  <th scope="col" className="hidden md:table-cell">
                    Nachricht
                  </th>
                  <SortTh label="Status" field="status" sort={p.sort} dir={p.dir} baseHref="/admin/nachrichten" params={params} />
                  <th scope="col" className="hidden xl:table-cell">
                    E-Mails
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((m) => (
                  <tr key={m.id}>
                    <td className="whitespace-nowrap">
                      <Link href={`/admin/nachrichten/${m.id}`} className="row-link num-tabular">
                        {m.messageNumber}
                      </Link>
                    </td>
                    <td className="hidden whitespace-nowrap sm:table-cell">{fmtDateTime(m.createdAt)}</td>
                    <td>
                      <span className="font-semibold">{m.name}</span>
                      <span className="block break-all text-xs text-ink-600">{m.email}</span>
                    </td>
                    <td className="hidden max-w-sm md:table-cell">
                      {m.subject && <span className="block font-semibold">{m.subject}</span>}
                      <span className="line-clamp-2 text-ink-700">{m.message}</span>
                    </td>
                    <td>
                      <MessageStatusBadge status={m.status} />
                    </td>
                    <td className="hidden xl:table-cell">
                      <MailStatusBadge status={m.adminMailStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={p.page} pages={pages} baseHref="/admin/nachrichten" params={params} />
      </div>
    </>
  );
}
