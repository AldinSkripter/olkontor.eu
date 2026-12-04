import Link from 'next/link';
import { Reveal } from '@/components/ui/Reveal';
import { IconArrow, PictoBarrel, PictoCalendar, PictoDrop, PictoFryer } from '@/components/ui/icons';
import type { ServiceArea, Service, TargetGroup, OilType } from '@/generated/prisma/client';
import { DROP_PATH } from '@/components/brand/geometry';

/** Ablauf als Zeitleiste: große Outline-Ziffern, verbunden durch eine Linie mit Öltropfen-Markern */
export function ProcessTimeline({ steps, tone = 'light' }: { steps: { title: string; text: string }[]; tone?: 'light' | 'dark' }) {
  const dark = tone === 'dark';
  return (
    <ol className="relative grid gap-10 md:grid-cols-4 md:gap-6">
      <span
        aria-hidden="true"
        className={`absolute left-[1.15rem] top-3 h-[calc(100%-1.5rem)] w-px md:left-0 md:top-[5.2rem] md:h-px md:w-full ${dark ? 'bg-white/20' : 'bg-ink-300'}`}
      />
      {steps.map((s, i) => (
        <li key={s.title} className="relative pl-12 md:pl-0">
          <Reveal delay={i * 90}>
            <span
              aria-hidden="true"
              className={`num-tabular hidden font-display text-[5.5rem] font-extrabold leading-none md:block ${dark ? 'text-transparent [-webkit-text-stroke:1.5px_#f2cc60]' : 'text-transparent [-webkit-text-stroke:1.5px_#191919]'}`}
            >
              {String(i + 1).padStart(2, '0')}
            </span>
            <svg
              viewBox="0 0 48 69"
              aria-hidden="true"
              className="absolute left-2 top-1 h-6 w-auto md:static md:mt-5 md:h-8"
            >
              <path d={DROP_PATH} transform="translate(-8 -3)" fill="#d4a017" />
            </svg>
            <p className={`mt-3 text-xs font-bold uppercase tracking-[0.16em] md:hidden ${dark ? 'text-gold-300' : 'text-gold-700'}`}>Schritt {String(i + 1).padStart(2, '0')}</p>
            <h3 className="mt-1 text-xl md:mt-4 md:text-[1.35rem]">{s.title}</h3>
            <p className={`mt-3 text-[0.98rem] leading-relaxed ${dark ? 'text-ink-300' : 'text-ink-700'}`}>{s.text}</p>
          </Reveal>
        </li>
      ))}
    </ol>
  );
}

const PICTOS = [PictoBarrel, PictoFryer, PictoDrop, PictoCalendar];

export function ServiceRows({ services }: { services: Service[] }) {
  return (
    <ul className="border-t border-ink-300">
      {services.map((s, i) => {
        const Picto = PICTOS[i % PICTOS.length];
        const inner = (
          <>
            <Picto className="mt-1 shrink-0 text-gold-700" />
            <div className="min-w-0 flex-1">
              <h3 className="text-xl sm:text-2xl">{s.title}</h3>
              <p className="mt-2 max-w-xl text-[0.98rem] leading-relaxed text-ink-700">{s.summary}</p>
            </div>
            {s.href && (
              <span className="mt-2 hidden shrink-0 items-center gap-2 text-sm font-bold sm:inline-flex">
                Mehr erfahren
                <IconArrow width={18} height={18} className="transition-transform group-hover:translate-x-1" />
              </span>
            )}
          </>
        );
        return (
          <li key={s.id} className="border-b border-ink-300">
            <Reveal delay={i * 60}>
              {s.href ? (
                <Link href={s.href} className="group flex items-start gap-5 py-6 transition-colors hover:bg-white/60 sm:gap-7 sm:px-3 sm:py-8">
                  {inner}
                </Link>
              ) : (
                <div className="flex items-start gap-5 py-6 sm:gap-7 sm:px-3 sm:py-8">{inner}</div>
              )}
            </Reveal>
          </li>
        );
      })}
    </ul>
  );
}

export function AudienceRows({ groups }: { groups: TargetGroup[] }) {
  return (
    <ul className="grid border-t border-white/15 sm:grid-cols-2 lg:grid-cols-3">
      {groups.map((g, i) => {
        const body = (
          <>
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="text-xl">{g.title}</h3>
              {g.href && <IconArrow width={18} height={18} className="shrink-0 text-gold-400 transition-transform group-hover:translate-x-1" />}
            </div>
            <p className="mt-2 text-[0.95rem] leading-relaxed text-ink-300">{g.summary}</p>
          </>
        );
        return (
          <li key={g.id} className="border-b border-white/15 sm:[&:nth-child(odd)]:border-r lg:[&:nth-child(odd)]:border-r-0 lg:[&:not(:nth-child(3n))]:border-r">
            <Reveal delay={(i % 3) * 60}>
              {g.href ? (
                <Link href={g.href} className="group block p-6 transition-colors hover:bg-white/5 sm:p-7">
                  {body}
                </Link>
              ) : (
                <div className="p-6 sm:p-7">{body}</div>
              )}
            </Reveal>
          </li>
        );
      })}
    </ul>
  );
}

export function OilLists({ oils, notTitle, notText }: { oils: OilType[]; notTitle: string; notText: string }) {
  const accepted = oils.filter((o) => o.acceptedHint);
  return (
    <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:gap-12">
      <ul className="divide-y divide-ink-300 border-y border-ink-300">
        {accepted.map((o) => (
          <li key={o.id} className="flex items-start gap-4 py-4">
            <span aria-hidden="true" className="mt-2.5 h-2.5 w-2.5 shrink-0 bg-gold-500" />
            <div>
              <p className="font-display text-lg font-bold leading-snug">{o.label}</p>
              {o.description && <p className="mt-0.5 text-[0.95rem] text-ink-600">{o.description}</p>}
            </div>
          </li>
        ))}
      </ul>
      <div className="on-dark self-start bg-ink-950 p-7 text-ivory-100 sm:p-9">
        <p className="eyebrow">Wichtige Abgrenzung</p>
        <h3 className="mt-4 text-2xl text-gold-300">{notTitle}</h3>
        <p className="mt-4 leading-relaxed text-ink-200">{notText}</p>
      </div>
    </div>
  );
}

export function AreaChips({ areas }: { areas: ServiceArea[] }) {
  if (!areas.length) return null;
  return (
    <ul className="flex flex-wrap gap-3">
      {areas.map((a) => (
        <li key={a.id}>
          {a.landingEnabled ? (
            <Link href={`/einsatzgebiet/${a.slug}`} className="group inline-flex min-h-11 items-center gap-2 border-[1.5px] border-ink-950 bg-white px-4 py-2 font-semibold transition-colors hover:bg-ink-950 hover:text-ivory-50">
              {a.name}
              <IconArrow width={16} height={16} className="transition-transform group-hover:translate-x-0.5" />
            </Link>
          ) : (
            <span className="inline-flex min-h-11 items-center border-[1.5px] border-ink-300 bg-white px-4 py-2 font-semibold">{a.name}</span>
          )}
        </li>
      ))}
    </ul>
  );
}

