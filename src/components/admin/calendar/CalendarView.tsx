import Link from 'next/link';
import { Badge } from '@/components/admin/ui';
import { PICKUP_STATUS_LABEL } from '@/lib/labels';
import {
  WEEKDAYS_SHORT, formatDayLong, formatDayShort, formatLiters, formatTime, groupByDay, parseDayKey, shiftAnchor, todayKey,
  type CalendarRange, type CalendarView as View,
} from '@/lib/services/pickups-logic';
import type { PickupView } from '@/lib/services/pickups';

const STATUS_TONE: Record<string, 'gold' | 'dark' | 'blue' | 'red' | 'neutral'> = {
  GEPLANT: 'gold',
  BESTAETIGT: 'dark',
  ABGESCHLOSSEN: 'neutral',
  VERSCHOBEN: 'blue',
  STORNIERT: 'red',
};

const ITEM_STYLE: Record<string, string> = {
  GEPLANT: 'border-gold-400 bg-gold-50',
  BESTAETIGT: 'border-ink-950 bg-white',
  ABGESCHLOSSEN: 'border-ink-300 bg-ivory-100 text-ink-700',
  VERSCHOBEN: 'border-[#b8d0e6] bg-[#eef4fa]',
  STORNIERT: 'border-ink-200 bg-white text-ink-400 line-through',
};

function href(base: string, params: Record<string, string | undefined>, view: View, date: string) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
  sp.set('ansicht', view);
  sp.set('datum', date);
  return `${base}?${sp}`;
}

function Item({ p, compact }: { p: PickupView; compact?: boolean }) {
  return (
    <Link
      href={`/admin/abholungen/${p.id}`}
      className={`block rounded-sm border-l-4 px-2 py-1 text-xs leading-snug transition-shadow hover:shadow-card focus-visible:outline ${ITEM_STYLE[p.status]}`}
      title={`${formatTime(p.scheduledAt)} Uhr · ${p.customer.companyName} · ${PICKUP_STATUS_LABEL[p.status]}`}
    >
      <span className="num-tabular font-bold">{formatTime(p.scheduledAt)}</span>{' '}
      <span className="font-semibold">{p.customer.companyName}</span>
      {!compact && (p.estimatedLiters || p.actualLiters) && (
        <span className="block text-ink-600">{formatLiters(p.status === 'ABGESCHLOSSEN' ? p.actualLiters : p.estimatedLiters)}</span>
      )}
    </Link>
  );
}

function Agenda({ days, byDay, today }: { days: string[]; byDay: Record<string, PickupView[]>; today: string }) {
  const filled = days.filter((d) => byDay[d]?.length);
  if (!filled.length) return <p className="px-4 py-10 text-center text-sm text-ink-600">Keine Abholungen im gewählten Zeitraum.</p>;
  return (
    <ol className="divide-y divide-ink-100">
      {filled.map((d) => (
        <li key={d} className="px-4 py-3">
          <h3 className={`mb-2 text-sm font-bold ${d === today ? 'text-gold-800' : ''}`}>
            {formatDayLong(d)}
            {d === today && <span className="ml-2 a-badge a-badge-gold">Heute</span>}
          </h3>
          <ul className="space-y-2">
            {byDay[d].map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <Item p={p} />
                </div>
                <Badge tone={STATUS_TONE[p.status]}>{PICKUP_STATUS_LABEL[p.status]}</Badge>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}

/** Serverseitig gerenderter Kalender (Tag/Woche/Monat). Auf kleinen Bildschirmen als Agenda-Liste. */
export function CalendarView({ range, items, baseHref, params }: { range: CalendarRange; items: PickupView[]; baseHref: string; params: Record<string, string | undefined> }) {
  const byDay = groupByDay(items, (p) => p.scheduledAt);
  const today = todayKey();
  const views: [View, string][] = [['tag', 'Tag'], ['woche', 'Woche'], ['monat', 'Monat']];
  return (
    <div className="a-card overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-ink-100 p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Link href={href(baseHref, params, range.view, shiftAnchor(range.view, range.anchor, -1))} className="btn btn-outline btn-sm" aria-label="Zurück">
            ←
          </Link>
          <Link href={href(baseHref, params, range.view, today)} className="btn btn-outline btn-sm">
            Heute
          </Link>
          <Link href={href(baseHref, params, range.view, shiftAnchor(range.view, range.anchor, 1))} className="btn btn-outline btn-sm" aria-label="Weiter">
            →
          </Link>
          <h2 className="ml-2 font-display text-lg font-bold" aria-live="polite">
            {range.title}
          </h2>
        </div>
        <div role="tablist" aria-label="Kalenderansicht" className="inline-flex overflow-hidden rounded-sm border border-ink-300">
          {views.map(([v, label]) => (
            <Link
              key={v}
              role="tab"
              aria-selected={range.view === v}
              href={href(baseHref, params, v, range.anchor)}
              className={`px-4 py-1.5 text-sm font-semibold ${range.view === v ? 'bg-ink-950 text-ivory-50' : 'bg-white hover:bg-ivory-200'}`}
            >
              {label}
            </Link>
          ))}
        </div>
      </div>

      {/* Mobil: Agenda */}
      <div className="md:hidden">
        <Agenda days={range.days} byDay={byDay} today={today} />
      </div>

      {/* Desktop */}
      <div className="hidden md:block">
        {range.view === 'tag' && <Agenda days={range.days} byDay={byDay} today={today} />}
        {range.view === 'woche' && (
          <div className="grid grid-cols-7 divide-x divide-ink-100">
            {range.days.map((d) => (
              <div key={d} className={`min-h-48 p-2 ${d === today ? 'bg-gold-50/60' : ''}`}>
                <Link href={href(baseHref, params, 'tag', d)} className="mb-2 block text-xs font-bold uppercase tracking-wide text-ink-600 hover:text-ink-950">
                  {formatDayShort(d)}
                </Link>
                <ul className="space-y-1.5">
                  {(byDay[d] ?? []).map((p) => (
                    <li key={p.id}>
                      <Item p={p} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
        {range.view === 'monat' && (
          <div>
            <div className="grid grid-cols-7 border-b border-ink-100 bg-ivory-100 text-center text-xs font-bold uppercase tracking-wide text-ink-600">
              {WEEKDAYS_SHORT.map((d) => (
                <div key={d} className="py-2">
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {range.days.map((d) => {
                const inMonth = parseDayKey(d)!.m === range.monthOf;
                const list = byDay[d] ?? [];
                return (
                  <div key={d} className={`min-h-28 border-b border-r border-ink-100 p-1.5 ${inMonth ? '' : 'bg-ivory-100/70 text-ink-400'} ${d === today ? 'bg-gold-50' : ''}`}>
                    <Link href={href(baseHref, params, 'tag', d)} className={`mb-1 inline-block rounded-sm px-1 text-xs font-bold hover:bg-ink-950 hover:text-ivory-50 ${d === today ? 'bg-gold-500 text-ink-950' : ''}`}>
                      {parseDayKey(d)!.d}
                    </Link>
                    <ul className="space-y-1">
                      {list.slice(0, 3).map((p) => (
                        <li key={p.id}>
                          <Item p={p} compact />
                        </li>
                      ))}
                    </ul>
                    {list.length > 3 && (
                      <Link href={href(baseHref, params, 'tag', d)} className="mt-1 block text-xs font-semibold text-ink-600 underline">
                        +{list.length - 3} weitere
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
